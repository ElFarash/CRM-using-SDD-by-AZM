import uuid

from pydantic import BaseModel, Field


class PublicTicketRequest(BaseModel):
    name: str = Field(..., min_length=1)
    contact: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)


class PublicTicketResponse(BaseModel):
    ticket_id: uuid.UUID
