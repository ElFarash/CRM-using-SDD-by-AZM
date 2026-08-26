import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.ticket import Ticket
from src.models.ticket_event import TicketEvent


async def record_event(
    session: AsyncSession,
    ticket: Ticket,
    event_type: str,
    description: str,
    actor_id: uuid.UUID,
) -> TicketEvent:
    event = TicketEvent(
        ticket_id=ticket.id,
        event_type=event_type,
        description=description,
        actor_id=actor_id,
    )
    session.add(event)
    return event


async def list_events(session: AsyncSession, ticket_id: uuid.UUID) -> list[TicketEvent]:
    result = await session.execute(
        select(TicketEvent)
        .options(selectinload(TicketEvent.actor))
        .where(TicketEvent.ticket_id == ticket_id)
        .order_by(TicketEvent.created_at.asc())
    )
    return list(result.scalars().all())
