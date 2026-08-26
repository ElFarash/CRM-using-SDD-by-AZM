from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.schemas.channel_message import (
    ChannelWebhookPayload,
    ChannelWebhookResponse,
)
from src.services import channel_message_service, intake_service

router = APIRouter(prefix="/api/channels", tags=["channels"])

_SLUG_TO_CHANNEL_TYPE = {
    "whatsapp": "whatsapp",
    "sms": "sms",
    "live-chat": "live_chat",
}


@router.post("/{channel}/webhook", response_model=ChannelWebhookResponse, status_code=201)
async def channel_webhook(
    channel: str,
    payload: ChannelWebhookPayload,
    db: AsyncSession = Depends(get_db),
) -> ChannelWebhookResponse:
    """Unauthenticated by design — represents inbound calls from external (stubbed)
    providers (FR-015, Constitution VII documented exception; see plan.md)."""
    channel_type = _SLUG_TO_CHANNEL_TYPE.get(channel)
    if channel_type is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown channel '{channel}'."
        )

    existing = await channel_message_service.find_by_external_id(
        db, channel_type, payload.external_message_id
    )
    if existing:
        return ChannelWebhookResponse(ticket_id=existing.ticket_id, channel_message_id=existing.id)

    sender = payload.sender.strip()
    thread_ticket_id = await channel_message_service.find_ticket_by_sender(db, channel_type, sender)

    if thread_ticket_id:
        ticket = await intake_service.append_to_ticket(
            db,
            ticket_id=thread_ticket_id,
            channel_type=channel_type,
            body=payload.body,
            sender_identifier=sender,
            external_message_id=payload.external_message_id,
        )
    else:
        customer = await intake_service.find_or_create_customer(db, sender, None)
        ticket = await intake_service.create_ticket_from_channel(
            db,
            channel_type=channel_type,
            customer=customer,
            subject=f"{channel_type.replace('_', ' ').title()} request from {sender}",
            body=payload.body,
            sender_identifier=sender,
            external_message_id=payload.external_message_id,
        )

    message = await channel_message_service.get_last_message(db, ticket.id)
    return ChannelWebhookResponse(ticket_id=ticket.id, channel_message_id=message.id)
