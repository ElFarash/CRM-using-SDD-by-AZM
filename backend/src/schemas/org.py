import uuid

from pydantic import BaseModel, Field


class OrgAssignmentWarning(BaseModel):
    assigned_user_count: int
    open_ticket_count: int


class OrgItemOut(BaseModel):
    id: uuid.UUID
    name: str
    code: str
    is_active: bool
    assigned_user_count: int = 0
    open_ticket_count: int = 0
    warning: OrgAssignmentWarning | None = None

    model_config = {"from_attributes": True}


class OrgListResponse(BaseModel):
    items: list[OrgItemOut]


class OrgItemCreate(BaseModel):
    name: str = Field(..., min_length=1)
    code: str = Field(..., min_length=1)


class OrgItemUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    is_active: bool | None = None
