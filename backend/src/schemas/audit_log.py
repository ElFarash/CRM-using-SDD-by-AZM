import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

AuditEntityType = Literal["ticket", "customer", "user", "kb_article"]
AuditAction = Literal["create", "update", "delete"]


class AuditLogEntryOut(BaseModel):
    id: uuid.UUID
    entity_type: str
    entity_id: uuid.UUID
    action: str
    actor_id: uuid.UUID | None = None
    actor_name_snapshot: str
    changes: dict | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AuditLogListResponse(BaseModel):
    items: list[AuditLogEntryOut]
    total: int
