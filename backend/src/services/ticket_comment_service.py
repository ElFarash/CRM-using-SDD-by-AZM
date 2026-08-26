import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.ticket_comment import TicketComment


async def add_comment(
    session: AsyncSession, ticket_id: uuid.UUID, text: str, author_id: uuid.UUID
) -> TicketComment:
    comment = TicketComment(ticket_id=ticket_id, text=text.strip(), author_id=author_id)
    session.add(comment)
    await session.commit()
    await session.refresh(comment)

    result = await session.execute(
        select(TicketComment)
        .options(selectinload(TicketComment.author))
        .where(TicketComment.id == comment.id)
    )
    return result.scalar_one()


async def list_comments(session: AsyncSession, ticket_id: uuid.UUID) -> list[TicketComment]:
    result = await session.execute(
        select(TicketComment)
        .options(selectinload(TicketComment.author))
        .where(TicketComment.ticket_id == ticket_id)
        .order_by(TicketComment.created_at.asc())
    )
    return list(result.scalars().all())
