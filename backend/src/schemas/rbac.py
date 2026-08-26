import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class PermissionOut(BaseModel):
    id: uuid.UUID
    code: str
    description: str

    model_config = {"from_attributes": True}


class PermissionListResponse(BaseModel):
    items: list[PermissionOut]


class RoleOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None = None
    is_active: bool
    permissions: list[PermissionOut]

    model_config = {"from_attributes": True}


class RoleListResponse(BaseModel):
    items: list[RoleOut]


class RoleCreate(BaseModel):
    name: str = Field(..., min_length=1)
    description: str | None = None
    permission_ids: list[uuid.UUID] = Field(default_factory=list)


class RoleUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    is_active: bool | None = None
    permission_ids: list[uuid.UUID] | None = None


class UserRoleAssignmentUpdate(BaseModel):
    role_ids: list[uuid.UUID] = Field(default_factory=list)
