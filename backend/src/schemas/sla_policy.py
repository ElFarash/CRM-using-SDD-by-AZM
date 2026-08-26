import uuid
from datetime import datetime

from pydantic import BaseModel, Field, model_validator


class PriorityRefOut(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class CategoryRefOut(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class SlaPolicyCreate(BaseModel):
    priority_id: uuid.UUID
    category_id: uuid.UUID | None = None
    response_minutes: int = Field(..., gt=0)
    resolution_minutes: int = Field(..., gt=0)

    @model_validator(mode="after")
    def validate_resolution_not_shorter(self) -> "SlaPolicyCreate":
        if self.resolution_minutes < self.response_minutes:
            raise ValueError("resolution_minutes must be >= response_minutes.")
        return self


class SlaPolicyUpdate(BaseModel):
    priority_id: uuid.UUID | None = None
    category_id: uuid.UUID | None = None
    response_minutes: int | None = Field(default=None, gt=0)
    resolution_minutes: int | None = Field(default=None, gt=0)
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_resolution_not_shorter(self) -> "SlaPolicyUpdate":
        if (
            self.resolution_minutes is not None
            and self.response_minutes is not None
            and self.resolution_minutes < self.response_minutes
        ):
            raise ValueError("resolution_minutes must be >= response_minutes.")
        return self


class SlaPolicyOut(BaseModel):
    id: uuid.UUID
    priority: PriorityRefOut
    category: CategoryRefOut | None = None
    response_minutes: int
    resolution_minutes: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class SlaPolicyListResponse(BaseModel):
    items: list[SlaPolicyOut]
