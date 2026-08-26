import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

NotificationType = Literal["assignment", "sla_breach", "escalation"]


class NotificationOut(BaseModel):
    id: uuid.UUID
    type: NotificationType
    message: str
    ticket_id: uuid.UUID | None = None
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationListResponse(BaseModel):
    items: list[NotificationOut]
    unread_count: int


class NotificationReadUpdate(BaseModel):
    is_read: bool
