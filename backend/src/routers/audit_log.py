import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.audit_log import AuditLogEntryOut, AuditLogListResponse
from src.security.permissions import require_permission
from src.services import audit_service

router = APIRouter(prefix="/api/audit-log", tags=["audit-log"])


@router.get("", response_model=AuditLogListResponse)
async def list_audit_log(
    entity_type: str | None = None,
    entity_id: uuid.UUID | None = None,
    actor_id: uuid.UUID | None = None,
    date_from: datetime | date | None = None,
    date_to: datetime | date | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _: User = Depends(require_permission("audit:view")),
    db: AsyncSession = Depends(get_db),
) -> AuditLogListResponse:
    entries, total = await audit_service.list_entries(
        db,
        entity_type=entity_type,
        entity_id=entity_id,
        actor_id=actor_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )
    return AuditLogListResponse(
        items=[AuditLogEntryOut.model_validate(e) for e in entries], total=total
    )
