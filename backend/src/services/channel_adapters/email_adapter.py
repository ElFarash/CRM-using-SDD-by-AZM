import email
import re
import uuid
from email.header import decode_header
from email.message import Message

from sqlalchemy import cast, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import String

from src.models.ticket import Ticket
from src.services import channel_message_service
from src.services.channel_adapters.base import ChannelAdapter, ChannelMessageDraft, DeliveryResult

_SUBJECT_TOKEN_RE = re.compile(r"\[TCK-([0-9a-fA-F]{8})\]")


def _decode(value: str | None) -> str:
    if not value:
        return ""
    parts = decode_header(value)
    decoded = ""
    for text, charset in parts:
        if isinstance(text, bytes):
            decoded += text.decode(charset or "utf-8", errors="replace")
        else:
            decoded += text
    return decoded


def _extract_body(message: Message) -> str:
    if message.is_multipart():
        for part in message.walk():
            if part.get_content_type() == "text/plain" and not part.get_filename():
                payload = part.get_payload(decode=True)
                if payload:
                    charset = part.get_content_charset() or "utf-8"
                    return payload.decode(charset, errors="replace")
        return ""
    payload = message.get_payload(decode=True)
    if not payload:
        return ""
    charset = message.get_content_charset() or "utf-8"
    return payload.decode(charset, errors="replace")


def stamp_subject(ticket_id: uuid.UUID, subject: str) -> str:
    token = f"[TCK-{str(ticket_id)[:8]}]"
    if token in subject:
        return subject
    return f"{token} {subject}".strip()


class EmailAdapter(ChannelAdapter):
    channel_type = "email"

    async def receive(self, raw_payload: dict) -> ChannelMessageDraft:
        raw_bytes: bytes = raw_payload["raw_bytes"]
        session: AsyncSession = raw_payload["session"]

        message = email.message_from_bytes(raw_bytes)
        sender_name, sender_address = email.utils.parseaddr(_decode(message.get("From")))
        subject = _decode(message.get("Subject"))
        body = _extract_body(message)
        message_id = (message.get("Message-ID") or "").strip()

        thread_ticket_id = await self._resolve_thread(session, message, subject)

        return ChannelMessageDraft(
            sender_identifier=sender_address.strip().lower(),
            sender_name=sender_name or None,
            body=body,
            external_message_id=message_id or str(uuid.uuid4()),
            thread_ticket_id=str(thread_ticket_id) if thread_ticket_id else None,
        )

    async def _resolve_thread(
        self, session: AsyncSession, message: Message, subject: str
    ) -> uuid.UUID | None:
        references = f"{message.get('In-Reply-To', '')} {message.get('References', '')}"
        for candidate_id in references.split():
            candidate_id = candidate_id.strip()
            if not candidate_id:
                continue
            ticket_id = await channel_message_service.find_ticket_by_external_id(
                session, self.channel_type, candidate_id
            )
            if ticket_id:
                return ticket_id

        match = _SUBJECT_TOKEN_RE.search(subject)
        if match:
            prefix = match.group(1)
            result = await session.execute(
                select(Ticket.id).where(cast(Ticket.id, String).like(f"{prefix}%"))
            )
            ticket_id = result.scalars().first()
            if ticket_id:
                return ticket_id

        return None

    async def send(self, to_identifier: str, subject: str, body: str) -> DeliveryResult:
        from src.services.email_service import send_plain_email  # avoid import cycle

        try:
            await send_plain_email(to_identifier, subject, body)
            return DeliveryResult(status="sent")
        except Exception:
            return DeliveryResult(status="failed")
