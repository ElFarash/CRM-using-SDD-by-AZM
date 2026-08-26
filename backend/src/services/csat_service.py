import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.customer import Customer
from src.models.ticket import Ticket
from src.services import ticket_service
from src.services.portal_ticket_service import get_owned_ticket


async def submit_rating(
    session: AsyncSession,
    customer: Customer,
    ticket_id: uuid.UUID,
    rating: int,
    comment: str | None,
) -> Ticket:
    ticket = await get_owned_ticket(session, customer, ticket_id)

    if ticket.status != "closed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This ticket is not closed."
        )
    if ticket.csat_submitted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This ticket has already been rated."
        )

    ticket.csat_rating = rating
    ticket.csat_comment = comment
    ticket.csat_submitted_at = datetime.now(timezone.utc)
    await session.commit()
    return await ticket_service.get_ticket_by_id(session, ticket_id)
