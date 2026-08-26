import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from src.schemas.customer import AuthorOut as UserRefOut
from src.schemas.ticket import CustomerRefOut


class TicketRefOut(BaseModel):
    id: uuid.UUID
    title: str

    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1)
    due_date: date
    ticket_id: uuid.UUID | None = None
    customer_id: uuid.UUID | None = None


class TaskCompletionUpdate(BaseModel):
    is_complete: bool


class TaskOut(BaseModel):
    id: uuid.UUID
    title: str
    due_date: date
    is_complete: bool
    ticket: TicketRefOut | None = None
    customer: CustomerRefOut | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TaskListResponse(BaseModel):
    items: list[TaskOut]
