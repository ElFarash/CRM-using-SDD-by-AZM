import uuid
from datetime import datetime

from pydantic import BaseModel, Field, model_validator


class AuthorOut(BaseModel):
    id: uuid.UUID
    full_name: str

    model_config = {"from_attributes": True}


class CustomerCreate(BaseModel):
    name: str = Field(..., min_length=1)
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    department_id: uuid.UUID | None = None
    branch_id: uuid.UUID | None = None

    @model_validator(mode="after")
    def validate_contact_info(self) -> "CustomerCreate":
        if not (self.email and self.email.strip()) and not (self.phone and self.phone.strip()):
            raise ValueError("At least one of email or phone must be provided.")
        return self


class CustomerUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    department_id: uuid.UUID | None = None
    branch_id: uuid.UUID | None = None


class CustomerOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    department_id: uuid.UUID | None = None
    branch_id: uuid.UUID | None = None
    external_source_id: str | None = None
    last_synced_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CustomerListResponse(BaseModel):
    items: list[CustomerOut]


class CustomerNoteCreate(BaseModel):
    text: str = Field(..., min_length=1)


class CustomerNoteOut(BaseModel):
    id: uuid.UUID
    customer_id: uuid.UUID
    text: str
    author: AuthorOut
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerNoteListResponse(BaseModel):
    items: list[CustomerNoteOut]


class CustomerAttachmentOut(BaseModel):
    id: uuid.UUID
    customer_id: uuid.UUID
    original_filename: str
    content_type: str
    size_bytes: int
    uploader: AuthorOut
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerAttachmentListResponse(BaseModel):
    items: list[CustomerAttachmentOut]


class CustomerInteractionCreate(BaseModel):
    description: str = Field(..., min_length=1)


class CustomerInteractionOut(BaseModel):
    id: uuid.UUID
    customer_id: uuid.UUID
    description: str
    author: AuthorOut
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerInteractionListResponse(BaseModel):
    items: list[CustomerInteractionOut]
