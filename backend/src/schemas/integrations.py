import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

WebhookEventType = Literal["ticket.created", "ticket.closed", "ticket.escalated"]


# --- API Keys (admin-facing, contracts/admin-api.md) ---


class ApiKeyCreate(BaseModel):
    name: str = Field(..., min_length=1)


class ApiKeyOut(BaseModel):
    id: uuid.UUID
    name: str
    key_prefix: str
    is_active: bool
    last_used_at: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApiKeyCreateOut(ApiKeyOut):
    """Returned only from the create-key endpoint — the one and only time the raw token is
    exposed (FR-001)."""

    token: str


class ApiKeyListResponse(BaseModel):
    items: list[ApiKeyOut]


class ApiKeyUpdate(BaseModel):
    is_active: bool = False


# --- Webhooks (admin-facing) ---


class WebhookRegistrationCreate(BaseModel):
    target_url: str = Field(..., min_length=1, max_length=2048)
    event_types: list[WebhookEventType] = Field(..., min_length=1)


class WebhookRegistrationUpdate(BaseModel):
    is_active: bool | None = None
    event_types: list[WebhookEventType] | None = None


class WebhookRegistrationOut(BaseModel):
    id: uuid.UUID
    target_url: str
    event_types: list[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class WebhookRegistrationListResponse(BaseModel):
    items: list[WebhookRegistrationOut]


class WebhookDeliveryOut(BaseModel):
    id: uuid.UUID
    event_type: str
    ticket_id: uuid.UUID
    status: str
    attempt_count: int
    last_attempted_at: datetime | None = None
    last_response_status: int | None = None
    last_error: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class WebhookDeliveryListResponse(BaseModel):
    items: list[WebhookDeliveryOut]
    total: int


# --- ERP Sync (admin-facing) ---


class ErpSyncRunOut(BaseModel):
    id: uuid.UUID
    status: str
    started_at: datetime
    finished_at: datetime | None = None
    created_count: int
    updated_count: int
    skipped_count: int
    errors: list | None = None

    model_config = {"from_attributes": True}


class ErpSyncRunListResponse(BaseModel):
    items: list[ErpSyncRunOut]
    total: int


# --- Public API (API-key authenticated, contracts/public-api.md) ---
# Deliberately narrower than the internal TicketCreate/CustomerCreate/TicketOut/CustomerOut
# (research.md) — no internal-only fields (assignee_id, portal fields, ERP linkage fields).


class PublicApiCustomerCreate(BaseModel):
    name: str = Field(..., min_length=1)
    email: str | None = None
    phone: str | None = None
    company: str | None = None

    @model_validator(mode="after")
    def validate_contact_info(self) -> "PublicApiCustomerCreate":
        if not (self.email and self.email.strip()) and not (self.phone and self.phone.strip()):
            raise ValueError("At least one of email or phone must be provided.")
        return self


class PublicApiCustomerOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PublicApiCustomerListResponse(BaseModel):
    items: list[PublicApiCustomerOut]
    total: int


class PublicApiTicketCustomerInline(BaseModel):
    name: str = Field(..., min_length=1)
    email: str | None = None
    phone: str | None = None
    company: str | None = None


class PublicApiTicketCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str | None = None
    category_code: str
    priority_code: str
    customer_id: uuid.UUID | None = None
    customer: PublicApiTicketCustomerInline | None = None

    @model_validator(mode="after")
    def validate_customer_reference(self) -> "PublicApiTicketCreate":
        if self.customer_id is None and self.customer is None:
            raise ValueError("Either customer_id or an inline customer must be provided.")
        return self


class PublicApiTicketOut(BaseModel):
    id: uuid.UUID
    title: str
    status: str
    category: str
    priority: str
    customer_id: uuid.UUID
    created_at: datetime


class PublicApiTicketListResponse(BaseModel):
    items: list[PublicApiTicketOut]
    total: int
