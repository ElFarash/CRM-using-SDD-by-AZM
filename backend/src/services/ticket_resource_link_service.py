import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.article import Article
from src.models.ticket import Ticket
from src.models.ticket_suggested_resource import TicketSuggestedResource

_LOAD_OPTIONS = (selectinload(TicketSuggestedResource.article), selectinload(TicketSuggestedResource.linked_by))


async def link(
    session: AsyncSession, ticket_id: uuid.UUID, article_id: uuid.UUID, linked_by_id: uuid.UUID
) -> TicketSuggestedResource:
    ticket_result = await session.execute(select(Ticket).where(Ticket.id == ticket_id))
    if ticket_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    article_result = await session.execute(select(Article).where(Article.id == article_id))
    if article_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")

    resource = TicketSuggestedResource(ticket_id=ticket_id, article_id=article_id, linked_by_id=linked_by_id)
    session.add(resource)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This article is already linked to this ticket.",
        )

    result = await session.execute(
        select(TicketSuggestedResource).options(*_LOAD_OPTIONS).where(TicketSuggestedResource.id == resource.id)
    )
    return result.scalar_one()


async def list_for_ticket(session: AsyncSession, ticket_id: uuid.UUID) -> list[TicketSuggestedResource]:
    result = await session.execute(
        select(TicketSuggestedResource)
        .options(*_LOAD_OPTIONS)
        .where(TicketSuggestedResource.ticket_id == ticket_id)
        .order_by(TicketSuggestedResource.linked_at.desc())
    )
    return list(result.scalars().all())


async def unlink(session: AsyncSession, ticket_id: uuid.UUID, resource_id: uuid.UUID) -> None:
    result = await session.execute(
        select(TicketSuggestedResource).where(
            TicketSuggestedResource.id == resource_id, TicketSuggestedResource.ticket_id == ticket_id
        )
    )
    resource = result.scalar_one_or_none()
    if resource is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Suggested resource not found.")
    await session.delete(resource)
    await session.commit()
