import logging
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.notification import Notification
from src.models.user import User
from src.services.email_service import send_html_email

logger = logging.getLogger("notification_service")


async def create(
    session: AsyncSession,
    recipient_id: uuid.UUID,
    type_: str,
    message: str,
    ticket_id: uuid.UUID | None = None,
) -> Notification:
    notification = Notification(
        recipient_id=recipient_id, type=type_, message=message, ticket_id=ticket_id
    )
    session.add(notification)
    await session.commit()
    await session.refresh(notification)

    # Email is best-effort: failure must never suppress the in-app notification (FR-019).
    try:
        result = await session.execute(select(User).where(User.id == recipient_id))
        recipient = result.scalar_one_or_none()
        if recipient and recipient.email:
            # Uses the branding-aware sender (research.md/FR-013) — automatically falls back
            # to the exact prior plain-text-only behavior when no branding is configured.
            await send_html_email(recipient.email, f"CRM notification: {type_}", message)
    except Exception:
        logger.exception("Failed to send notification email to recipient %s", recipient_id)

    return notification


async def list_for_user(
    session: AsyncSession, user_id: uuid.UUID, unread_only: bool = False
) -> tuple[list[Notification], int]:
    stmt = select(Notification).where(Notification.recipient_id == user_id)
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    stmt = stmt.order_by(Notification.created_at.desc())

    result = await session.execute(stmt)
    items = list(result.scalars().all())

    count_result = await session.execute(
        select(func.count())
        .select_from(Notification)
        .where(Notification.recipient_id == user_id, Notification.is_read.is_(False))
    )
    unread_count = count_result.scalar_one()

    return items, unread_count


async def mark_read(
    session: AsyncSession, notification_id: uuid.UUID, user_id: uuid.UUID, is_read: bool
) -> Notification:
    result = await session.execute(
        select(Notification).where(
            Notification.id == notification_id, Notification.recipient_id == user_id
        )
    )
    notification = result.scalar_one_or_none()
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    notification.is_read = is_read
    await session.commit()
    await session.refresh(notification)
    return notification
