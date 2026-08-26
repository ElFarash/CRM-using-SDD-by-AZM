import uuid

from pydantic import BaseModel, EmailStr


class UserRefOut(BaseModel):
    id: uuid.UUID
    full_name: str
    email: EmailStr

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    items: list[UserRefOut]
