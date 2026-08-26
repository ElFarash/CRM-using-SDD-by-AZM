import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from src.schemas.customer import AuthorOut

TicketStatus = Literal["open", "in_progress", "resolved", "closed"]
TicketEventType = Literal["created", "status_changed", "assigned", "priority_changed", "escalated"]


class TicketCategoryOut(BaseModel):
    id: uuid.UUID
    name: str
    code: str
    is_active: bool

    model_config = {"from_attributes": True}


class TicketCategoryCreate(BaseModel):
    name: str = Field(..., min_length=1)
    code: str = Field(..., min_length=1)


class TicketCategoryUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    is_active: bool | None = None


class TicketCategoryListResponse(BaseModel):
    items: list[TicketCategoryOut]


class TicketPriorityOut(BaseModel):
    id: uuid.UUID
    name: str
    code: str
    sort_order: int
    is_active: bool

    model_config = {"from_attributes": True}


class TicketPriorityCreate(BaseModel):
    name: str = Field(..., min_length=1)
    code: str = Field(..., min_length=1)
    sort_order: int


class TicketPriorityUpdateAdmin(BaseModel):
    name: str | None = None
    code: str | None = None
    sort_order: int | None = None
    is_active: bool | None = None


class TicketPriorityListResponse(BaseModel):
    items: list[TicketPriorityOut]


class CustomerRefOut(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class TicketCreate(BaseModel):
    title: str = Field(..., min_length=1)
    description: str | None = None
    category_id: uuid.UUID
    priority_id: uuid.UUID
    customer_id: uuid.UUID
    department_id: uuid.UUID | None = None
    branch_id: uuid.UUID | None = None


class TicketOut(BaseModel):
    id: uuid.UUID
    title: str
    description: str | None = None
    status: TicketStatus
    is_escalated: bool
    category: TicketCategoryOut
    priority: TicketPriorityOut
    customer: CustomerRefOut
    assignee: AuthorOut | None = None
    department_id: uuid.UUID | None = None
    branch_id: uuid.UUID | None = None
    response_due_at: datetime | None = None
    resolution_due_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TicketListResponse(BaseModel):
    items: list[TicketOut]


class TicketPriorityUpdate(BaseModel):
    priority_id: uuid.UUID


class TicketAssignmentUpdate(BaseModel):
    assignee_id: uuid.UUID


class TicketStatusUpdate(BaseModel):
    status: TicketStatus


class TicketEscalationUpdate(BaseModel):
    is_escalated: bool


class TicketEventOut(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID
    event_type: TicketEventType
    description: str
    actor: AuthorOut
    created_at: datetime

    model_config = {"from_attributes": True}


class TicketEventListResponse(BaseModel):
    items: list[TicketEventOut]


class TicketCommentCreate(BaseModel):
    text: str = Field(..., min_length=1)


class TicketCommentOut(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID
    text: str
    author: AuthorOut
    created_at: datetime

    model_config = {"from_attributes": True}


class TicketCommentListResponse(BaseModel):
    items: list[TicketCommentOut]
