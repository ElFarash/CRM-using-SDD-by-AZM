import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.channel_message import ChannelMessage
from src.models.customer import Customer
from src.models.ticket import Ticket
from src.models.ticket_category import TicketCategory
from src.models.ticket_priority import TicketPriority
from src.models.user import User
from src.schemas.ticket import TicketCreate
from src.services import channel_message_service, ticket_service
from src.services.channel_adapters.email_adapter import stamp_subject
from src.services.channel_adapters.registry import get_adapter

SYSTEM_USER_EMAIL = "system@internal.local"


async def get_system_user_id(session: AsyncSession) -> uuid.UUID:
    result = await session.execute(select(User).where(User.email == SYSTEM_USER_EMAIL))
    user = result.scalar_one()
    return user.id


async def find_or_create_customer(
    session: AsyncSession, contact_identifier: str, name: str | None
) -> Customer:
    contact_identifier = contact_identifier.strip().lower()
    result = await session.execute(
        select(Customer).where(
            (Customer.email == contact_identifier) | (Customer.phone == contact_identifier)
        )
    )
    customer = result.scalar_one_or_none()
    if customer:
        return customer

    is_email = "@" in contact_identifier
    customer = Customer(
        name=name or contact_identifier,
        email=contact_identifier if is_email else None,
        phone=None if is_email else contact_identifier,
    )
    session.add(customer)
    await session.commit()
    await session.refresh(customer)
    return customer


async def _get_default_category_id(session: AsyncSession) -> uuid.UUID:
    result = await session.execute(select(TicketCategory).where(TicketCategory.code == "GENERAL"))
    category = result.scalar_one_or_none()
    if category is None:
        result = await session.execute(select(TicketCategory).order_by(TicketCategory.name).limit(1))
        category = result.scalar_one()
    return category.id


async def _get_default_priority_id(session: AsyncSession) -> uuid.UUID:
    result = await session.execute(
        select(TicketPriority).order_by(TicketPriority.sort_order.asc()).limit(1)
    )
    return result.scalar_one().id


async def create_ticket_from_channel(
    session: AsyncSession,
    channel_type: str,
    customer: Customer,
    subject: str,
    body: str,
    sender_identifier: str | None,
    external_message_id: str | None,
    delivery_status: str = "received",
) -> Ticket:
    system_user_id = await get_system_user_id(session)
    category_id = await _get_default_category_id(session)
    priority_id = await _get_default_priority_id(session)

    ticket = await ticket_service.create_ticket(
        session,
        TicketCreate(
            title=subject or "New request",
            description=body,
            category_id=category_id,
            priority_id=priority_id,
            customer_id=customer.id,
        ),
        system_user_id,
    )

    await channel_message_service.create(
        session,
        ticket_id=ticket.id,
        channel_type=channel_type,
        direction="inbound",
        body=body,
        delivery_status=delivery_status,
        sender_identifier=sender_identifier,
        external_message_id=external_message_id,
    )
    return ticket


async def append_to_ticket(
    session: AsyncSession,
    ticket_id: uuid.UUID,
    channel_type: str,
    body: str,
    sender_identifier: str | None,
    external_message_id: str | None,
    delivery_status: str = "received",
) -> Ticket:
    ticket = await ticket_service.get_ticket_by_id(session, ticket_id)

    await channel_message_service.create(
        session,
        ticket_id=ticket.id,
        channel_type=channel_type,
        direction="inbound",
        body=body,
        delivery_status=delivery_status,
        sender_identifier=sender_identifier,
        external_message_id=external_message_id,
    )

    if ticket.status in ("resolved", "closed"):
        system_user_id = await get_system_user_id(session)
        ticket = await ticket_service.change_status(session, ticket_id, "in_progress", system_user_id)

    return ticket


async def send_reply(
    session: AsyncSession, ticket_id: uuid.UUID, body: str, actor_id: uuid.UUID
) -> ChannelMessage:
    ticket = await ticket_service.get_ticket_by_id(session, ticket_id)
    last_message = await channel_message_service.get_last_message(session, ticket_id)
    if last_message is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This ticket has no prior channel message to reply on.",
        )

    adapter = get_adapter(last_message.channel_type)
    to_identifier = last_message.sender_identifier or (ticket.customer.email or ticket.customer.phone)
    subject = stamp_subject(ticket.id, f"Re: {ticket.title}")

    result = await adapter.send(to_identifier, subject, body)

    return await channel_message_service.create(
        session,
        ticket_id=ticket.id,
        channel_type=last_message.channel_type,
        direction="outbound",
        body=body,
        delivery_status=result.status,
        sender_identifier=to_identifier,
        external_message_id=result.external_message_id,
        actor_id=actor_id,
    )
