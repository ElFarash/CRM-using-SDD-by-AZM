import uuid

from fastapi import HTTPException, status

from sqlalchemy.ext.asyncio import AsyncSession

from src.models.customer import Customer
from src.models.ticket import Ticket
from src.services import intake_service, ticket_service


async def submit_ticket(session: AsyncSession, customer: Customer, title: str, description: str) -> Ticket:
    return await intake_service.create_ticket_from_channel(
        session,
        channel_type="portal",
        customer=customer,
        subject=title.strip(),
        body=description.strip(),
        sender_identifier=customer.email,
        external_message_id=None,
    )


async def list_my_tickets(session: AsyncSession, customer: Customer) -> list[Ticket]:
    return await ticket_service.list_tickets(session, customer_id=customer.id)


async def get_owned_ticket(session: AsyncSession, customer: Customer, ticket_id: uuid.UUID) -> Ticket:
    ticket = await ticket_service.get_ticket_by_id(session, ticket_id)
    if ticket.customer_id != customer.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    return ticket


async def get_my_ticket(session: AsyncSession, customer: Customer, ticket_id: uuid.UUID) -> Ticket:
    return await get_owned_ticket(session, customer, ticket_id)


async def reply_to_my_ticket(
    session: AsyncSession, customer: Customer, ticket_id: uuid.UUID, body: str
) -> Ticket:
    await get_owned_ticket(session, customer, ticket_id)
    return await intake_service.append_to_ticket(
        session,
        ticket_id,
        channel_type="portal",
        body=body.strip(),
        sender_identifier=customer.email,
        external_message_id=None,
    )
