import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.channel_message import ChannelMessage


async def find_by_external_id(
    session: AsyncSession, channel_type: str, external_message_id: str | None
) -> ChannelMessage | None:
    """Dedup lookup: has this exact provider message already been recorded? (FR-007)"""
    if not external_message_id:
        return None
    result = await session.execute(
        select(ChannelMessage).where(
            ChannelMessage.channel_type == channel_type,
            ChannelMessage.external_message_id == external_message_id,
        )
    )
    return result.scalar_one_or_none()


async def find_ticket_by_external_id(
    session: AsyncSession, channel_type: str, external_message_id: str
) -> uuid.UUID | None:
    """Thread-matching helper: resolve which ticket a referenced external message belongs to."""
    existing = await find_by_external_id(session, channel_type, external_message_id)
    return existing.ticket_id if existing else None


async def create(
    session: AsyncSession,
    ticket_id: uuid.UUID,
    channel_type: str,
    direction: str,
    body: str,
    delivery_status: str,
    sender_identifier: str | None = None,
    external_message_id: str | None = None,
    actor_id: uuid.UUID | None = None,
) -> ChannelMessage:
    message = ChannelMessage(
        ticket_id=ticket_id,
        channel_type=channel_type,
        direction=direction,
        body=body,
        sender_identifier=sender_identifier,
        external_message_id=external_message_id,
        delivery_status=delivery_status,
        actor_id=actor_id,
    )
    session.add(message)
    await session.commit()
    await session.refresh(message)
    return message


async def list_thread(session: AsyncSession, ticket_id: uuid.UUID) -> list[ChannelMessage]:
    result = await session.execute(
        select(ChannelMessage)
        .options(selectinload(ChannelMessage.actor))
        .where(ChannelMessage.ticket_id == ticket_id)
        .order_by(ChannelMessage.created_at.asc())
    )
    return list(result.scalars().all())


async def find_ticket_by_sender(
    session: AsyncSession, channel_type: str, sender_identifier: str
) -> uuid.UUID | None:
    """Thread-matching for stub channels (no message-id headers): find the most recent
    ticket that already has a message from this same sender on this channel."""
    result = await session.execute(
        select(ChannelMessage.ticket_id)
        .where(
            ChannelMessage.channel_type == channel_type,
            ChannelMessage.sender_identifier == sender_identifier,
        )
        .order_by(ChannelMessage.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def get_last_message(session: AsyncSession, ticket_id: uuid.UUID) -> ChannelMessage | None:
    result = await session.execute(
        select(ChannelMessage)
        .where(ChannelMessage.ticket_id == ticket_id)
        .order_by(ChannelMessage.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()
