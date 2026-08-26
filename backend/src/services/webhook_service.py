import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.config import settings
from src.db import async_session_factory
from src.models.ticket import Ticket
from src.models.user import User
from src.models.webhook import WebhookDelivery, WebhookRegistration
from src.services import audit_service

logger = logging.getLogger("webhook_service")

POLL_INTERVAL_SECONDS = 5
DELIVERY_TIMEOUT_SECONDS = 10.0


# --- Registration management (admin-facing) ---


async def register(
    session: AsyncSession, target_url: str, event_types: list[str], actor: User | None
) -> WebhookRegistration:
    webhook = WebhookRegistration(
        target_url=target_url.strip(),
        event_types=event_types,
        is_active=True,
        created_by_user_id=actor.id if actor is not None else None,
    )
    session.add(webhook)
    await session.flush()
    await audit_service.log(session, actor, "webhook", webhook.id, "create", None)
    await session.commit()
    await session.refresh(webhook)
    return webhook


async def list_registrations(session: AsyncSession) -> list[WebhookRegistration]:
    result = await session.execute(
        select(WebhookRegistration).order_by(WebhookRegistration.created_at.desc())
    )
    return list(result.scalars().all())


async def get_registration_by_id(session: AsyncSession, webhook_id: uuid.UUID) -> WebhookRegistration:
    result = await session.execute(
        select(WebhookRegistration).where(WebhookRegistration.id == webhook_id)
    )
    webhook = result.scalar_one_or_none()
    if webhook is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Webhook not found.")
    return webhook


async def update_registration(
    session: AsyncSession,
    webhook_id: uuid.UUID,
    is_active: bool | None,
    event_types: list[str] | None,
    actor: User | None,
) -> WebhookRegistration:
    webhook = await get_registration_by_id(session, webhook_id)
    changes: dict = {}

    if is_active is not None and is_active != webhook.is_active:
        changes["is_active"] = {"before": webhook.is_active, "after": is_active}
        webhook.is_active = is_active
    if event_types is not None and set(event_types) != set(webhook.event_types):
        changes["event_types"] = {"before": webhook.event_types, "after": event_types}
        webhook.event_types = event_types

    if changes:
        await audit_service.log(session, actor, "webhook", webhook.id, "update", changes)
    await session.commit()
    await session.refresh(webhook)
    return webhook


# --- Delivery enqueue (called synchronously from the ticket-mutation write path) ---


async def enqueue_delivery(session: AsyncSession, event_type: str, ticket: Ticket) -> None:
    """Inserts one WebhookDelivery row (status='pending') per matching ACTIVE
    WebhookRegistration, in the SAME transaction as the caller. Fast, synchronous DB insert
    only — never makes the outbound HTTP call itself (SC-006: a slow/dead webhook target must
    never block the ticket action that triggered it). Does not commit; caller commits."""
    result = await session.execute(
        select(WebhookRegistration).where(
            WebhookRegistration.is_active.is_(True),
            WebhookRegistration.event_types.any(event_type),
        )
    )
    registrations = list(result.scalars().all())
    if not registrations:
        return

    payload = {
        "event_type": event_type,
        "ticket_id": str(ticket.id),
        "ticket_title": ticket.title,
        "ticket_status": ticket.status,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    for registration in registrations:
        delivery = WebhookDelivery(
            webhook_registration_id=registration.id,
            event_type=event_type,
            ticket_id=ticket.id,
            payload=payload,
            status="pending",
        )
        session.add(delivery)


# --- Background dispatcher ---


async def _attempt_delivery(session: AsyncSession, delivery: WebhookDelivery, target_url: str) -> None:
    delivery.attempt_count += 1
    delivery.last_attempted_at = datetime.now(timezone.utc)

    try:
        async with httpx.AsyncClient(timeout=DELIVERY_TIMEOUT_SECONDS) as client:
            response = await client.post(target_url, json=delivery.payload)
        delivery.last_response_status = response.status_code
        if 200 <= response.status_code < 300:
            delivery.status = "delivered"
            delivery.last_error = None
            return
        delivery.last_error = f"Unexpected response status {response.status_code}."
    except Exception as exc:
        delivery.last_response_status = None
        delivery.last_error = (str(exc) or f"{type(exc).__name__} (no further detail)")[:500]

    if delivery.attempt_count < settings.webhook_max_retries:
        delivery.status = "retry_due"
        backoff_seconds = settings.webhook_retry_base_seconds * delivery.attempt_count
        delivery.next_retry_at = datetime.now(timezone.utc) + timedelta(seconds=backoff_seconds)
    else:
        delivery.status = "failed"
        delivery.next_retry_at = None


async def deliver_pending() -> None:
    """One poll cycle: selects due pending/retry_due deliveries and attempts each. Each
    delivery is fetched with its registration eagerly so the target URL is available without
    a second query per row."""
    async with async_session_factory() as session:
        now = datetime.now(timezone.utc)
        result = await session.execute(
            select(WebhookDelivery, WebhookRegistration)
            .join(WebhookRegistration, WebhookRegistration.id == WebhookDelivery.webhook_registration_id)
            .where(
                WebhookDelivery.status.in_(["pending", "retry_due"]),
                or_(WebhookDelivery.next_retry_at.is_(None), WebhookDelivery.next_retry_at <= now),
            )
        )
        rows = result.all()
        if not rows:
            return

        for delivery, registration in rows:
            await _attempt_delivery(session, delivery, registration.target_url)
            await session.commit()


async def run_forever() -> None:
    while True:
        try:
            await deliver_pending()
        except Exception:
            logger.exception("Webhook delivery cycle failed")
        await asyncio.sleep(POLL_INTERVAL_SECONDS)


# --- Delivery log (admin-facing) ---


async def list_deliveries(
    session: AsyncSession, webhook_id: uuid.UUID, page: int = 1, page_size: int = 50
) -> tuple[list[WebhookDelivery], int]:
    await get_registration_by_id(session, webhook_id)  # 404 if the webhook doesn't exist

    count_result = await session.execute(
        select(func.count())
        .select_from(WebhookDelivery)
        .where(WebhookDelivery.webhook_registration_id == webhook_id)
    )
    total = count_result.scalar_one()

    stmt = (
        select(WebhookDelivery)
        .where(WebhookDelivery.webhook_registration_id == webhook_id)
        .order_by(WebhookDelivery.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await session.execute(stmt)
    return list(result.scalars().all()), total
