import asyncio
import email.message
import logging
import uuid
from email.mime.image import MIMEImage
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import aioimaplib
import aiosmtplib

from src.config import settings
from src.db import async_session_factory
from src.services import channel_message_service, intake_service

logger = logging.getLogger("email_service")

POLL_INTERVAL_SECONDS = 60

_DEFAULT_ACCENT_COLOR = "#1D4ED8"


async def send_plain_email(to: str, subject: str, body: str) -> None:
    """Low-level SMTP send, shared by EmailAdapter.send (ticket replies) and
    notification_service (assignment/SLA-breach alerts) — see research.md. Raises on failure;
    callers decide how to handle that (EmailAdapter turns it into a DeliveryResult,
    notification_service logs and swallows it per FR-019)."""
    if not settings.smtp_host:
        raise RuntimeError("SMTP is not configured.")

    message = email.message.EmailMessage()
    message["From"] = settings.smtp_from_address
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    await aiosmtplib.send(
        message,
        hostname=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_user,
        password=settings.smtp_password,
        start_tls=True,
    )


def _guess_image_subtype(logo_bytes: bytes, logo_path: str) -> str:
    if logo_path.lower().endswith(".png") or logo_bytes[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if logo_path.lower().endswith((".jpg", ".jpeg")):
        return "jpeg"
    # SVG is not a valid MIMEImage subtype for mail clients that don't render SVG reliably;
    # fall back to treating it as a generic image part (best-effort — most mail clients that
    # matter for this POC render PNG/JPEG inline reliably, SVG inline support is inconsistent
    # across clients regardless of how it's attached).
    return "svg+xml"


async def send_html_email(
    to: str,
    subject: str,
    plain_body: str,
    html_body: str | None = None,
) -> None:
    """Branded HTML-capable send (research.md / FR-013). Builds a multipart/alternative
    message: the plain-text part is always present as a fallback, and — when branding is
    configured (a logo and/or primary color exist) — an HTML part is added as a
    multipart/related container with the logo inlined via a Content-ID reference, styled
    with the configured primary_color_hex as an accent color. Falls back to the exact
    existing plain-text-only behavior (send_plain_email) when no branding is configured,
    per research.md's "no visual regression when unconfigured" requirement."""
    if not settings.smtp_host:
        raise RuntimeError("SMTP is not configured.")

    from src.db import async_session_factory as _session_factory
    from src.services import branding_service

    async with _session_factory() as session:
        config = await branding_service.get_active(session)

    if config.logo_path is None and config.primary_color_hex is None:
        # No branding configured — preserve the exact existing plain-text-only behavior.
        await send_plain_email(to, subject, plain_body)
        return

    accent_color = config.primary_color_hex or _DEFAULT_ACCENT_COLOR
    logo_bytes: bytes | None = None
    if config.logo_path is not None:
        try:
            file_path = branding_service.get_logo_file_path(config.logo_path)
            logo_bytes = file_path.read_bytes()
        except FileNotFoundError:
            logo_bytes = None

    effective_html_body = html_body or f"<p>{plain_body}</p>"

    logo_html = (
        '<img src="cid:logo" alt="logo" style="max-height:48px;margin-bottom:12px;" />'
        if logo_bytes is not None
        else ""
    )
    html_document = f"""
    <html>
      <body style="margin:0;padding:0;font-family:sans-serif;">
        <div style="background-color:{accent_color};padding:16px 24px;">
          {logo_html}
        </div>
        <div style="padding:24px;color:#111827;">
          {effective_html_body}
        </div>
      </body>
    </html>
    """

    message = MIMEMultipart("alternative")
    message["From"] = settings.smtp_from_address
    message["To"] = to
    message["Subject"] = subject

    message.attach(MIMEText(plain_body, "plain"))

    if logo_bytes is not None:
        related = MIMEMultipart("related")
        related.attach(MIMEText(html_document, "html"))
        subtype = _guess_image_subtype(logo_bytes, config.logo_path)
        image_part = MIMEImage(logo_bytes, _subtype=subtype)
        image_part.add_header("Content-ID", "<logo>")
        image_part.add_header("Content-Disposition", "inline", filename="logo")
        related.attach(image_part)
        message.attach(related)
    else:
        message.attach(MIMEText(html_document, "html"))

    await aiosmtplib.send(
        message,
        hostname=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_user,
        password=settings.smtp_password,
        start_tls=True,
    )


async def _process_one_message(raw_bytes: bytes) -> None:
    from src.services.channel_adapters.email_adapter import EmailAdapter  # avoid import cycle

    adapter = EmailAdapter()
    async with async_session_factory() as session:
        draft = await adapter.receive({"raw_bytes": raw_bytes, "session": session})

        existing = await channel_message_service.find_by_external_id(
            session, adapter.channel_type, draft.external_message_id
        )
        if existing:
            return  # duplicate delivery — no-op (FR-007)

        if draft.thread_ticket_id:
            await intake_service.append_to_ticket(
                session,
                ticket_id=uuid.UUID(draft.thread_ticket_id),
                channel_type=adapter.channel_type,
                body=draft.body,
                sender_identifier=draft.sender_identifier,
                external_message_id=draft.external_message_id,
            )
        else:
            customer = await intake_service.find_or_create_customer(
                session, draft.sender_identifier, draft.sender_name
            )
            await intake_service.create_ticket_from_channel(
                session,
                channel_type=adapter.channel_type,
                customer=customer,
                subject=draft.sender_name or "New email request",
                body=draft.body,
                sender_identifier=draft.sender_identifier,
                external_message_id=draft.external_message_id,
            )


async def poll_once() -> None:
    if not settings.imap_host:
        logger.debug("IMAP not configured; skipping email poll cycle.")
        return

    client = aioimaplib.IMAP4_SSL(host=settings.imap_host, port=settings.imap_port)
    try:
        await client.wait_hello_from_server()
        await client.login(settings.imap_user, settings.imap_password)
        await client.select("INBOX")

        _, search_data = await client.search("UNSEEN")
        message_numbers = search_data[0].split() if search_data and search_data[0] else []

        for num in message_numbers:
            _, fetch_data = await client.fetch(num.decode() if isinstance(num, bytes) else num, "(RFC822)")
            raw_bytes = next((part for part in fetch_data if isinstance(part, (bytes, bytearray))), None)
            if not raw_bytes:
                continue
            try:
                await _process_one_message(bytes(raw_bytes))
            except Exception:
                logger.exception("Failed to process inbound email message %s", num)

        await client.logout()
    except Exception:
        logger.exception("Email poll cycle failed")


async def poll_forever() -> None:
    while True:
        await poll_once()
        await asyncio.sleep(POLL_INTERVAL_SECONDS)
