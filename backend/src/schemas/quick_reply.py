import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class QuickReplyCreate(BaseModel):
    title: str = Field(..., min_length=1)
    body: str = Field(..., min_length=1)


class QuickReplyUpdate(BaseModel):
    is_active: bool | None = None


class QuickReplyOut(BaseModel):
    id: uuid.UUID
    title: str
    body: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class QuickReplyListResponse(BaseModel):
    items: list[QuickReplyOut]
