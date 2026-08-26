import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from src.schemas.ticket import TicketStatus


class PortalSignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    name: str = Field(..., min_length=1)


class PortalLoginRequest(BaseModel):
    email: EmailStr
    password: str


class PortalCustomerOut(BaseModel):
    id: uuid.UUID
    email: EmailStr
    name: str

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    customer: PortalCustomerOut


class PortalTicketCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)


class PortalReplyCreate(BaseModel):
    body: str = Field(..., min_length=1)


class PortalRatingCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = None


class PortalChannelMessageOut(BaseModel):
    id: uuid.UUID
    direction: Literal["inbound", "outbound"]
    body: str
    author: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PortalTicketSummaryOut(BaseModel):
    id: uuid.UUID
    title: str
    status: TicketStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PortalTicketListResponse(BaseModel):
    items: list[PortalTicketSummaryOut]


class PortalTicketOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None = None
    status: TicketStatus
    created_at: datetime
    updated_at: datetime
    thread: list[PortalChannelMessageOut]
    csat_rating: int | None = None
    csat_comment: str | None = None
    csat_submitted_at: datetime | None = None

    model_config = {"from_attributes": True}


class PortalArticleCategoryOut(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class PortalArticleSummaryOut(BaseModel):
    id: uuid.UUID
    title: str
    category: PortalArticleCategoryOut

    model_config = {"from_attributes": True}


class PortalArticleListResponse(BaseModel):
    items: list[PortalArticleSummaryOut]


class PortalArticleOut(BaseModel):
    id: uuid.UUID
    title: str
    body: str
    category: PortalArticleCategoryOut
    tags: list[str]

    model_config = {"from_attributes": True}
