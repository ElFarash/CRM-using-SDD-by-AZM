import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.schemas.public import PublicTicketRequest, PublicTicketResponse
from src.services import intake_service

router = APIRouter(prefix="/api/public", tags=["public"])


@router.post("/tickets", response_model=PublicTicketResponse, status_code=201)
async def submit_public_ticket(
    data: PublicTicketRequest,
    db: AsyncSession = Depends(get_db),
) -> PublicTicketResponse:
    """Unauthenticated by design — reachable by anonymous visitors (FR-012, Constitution VII
    documented exception; see plan.md)."""
    customer = await intake_service.find_or_create_customer(db, data.contact, data.name)
    ticket = await intake_service.create_ticket_from_channel(
        db,
        channel_type="web_form",
        customer=customer,
        subject=f"Web form request from {data.name}",
        body=data.description,
        sender_identifier=data.contact.strip().lower(),
        external_message_id=str(uuid.uuid4()),
        delivery_status="received",
    )
    return PublicTicketResponse(ticket_id=ticket.id)
