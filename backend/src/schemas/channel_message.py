import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from src.schemas.customer import AuthorOut

ChannelType = Literal["email", "whatsapp", "sms", "live_chat", "web_form"]
Direction = Literal["inbound", "outbound"]
DeliveryStatus = Literal["received", "sent", "failed", "logged"]


class ChannelMessageOut(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID
    channel_type: ChannelType
    direction: Direction
    body: str
    delivery_status: DeliveryStatus
    actor: AuthorOut | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ChannelMessageListResponse(BaseModel):
    items: list[ChannelMessageOut]


class TicketReplyCreate(BaseModel):
    body: str = Field(..., min_length=1)


class ChannelWebhookPayload(BaseModel):
    external_message_id: str = Field(..., min_length=1)
    conversation_id: str = Field(..., min_length=1)
    sender: str = Field(..., min_length=1)
    body: str = Field(..., min_length=1)


class ChannelWebhookResponse(BaseModel):
    ticket_id: uuid.UUID
    channel_message_id: uuid.UUID
