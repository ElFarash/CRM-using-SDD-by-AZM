import uuid
from datetime import date, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.audit_log_entry import AuditLogEntry
from src.models.user import User


async def log(
    session: AsyncSession,
    actor: User | None,
    entity_type: str,
    entity_id: uuid.UUID,
    action: str,
    changes: dict | None,
) -> AuditLogEntry:
    """Insert an immutable audit log entry. Does not commit — callers are expected to be in
    the middle of a write-path transaction and commit once, atomically with the entity
    mutation itself, so an audit entry is never recorded without its corresponding change
    (or vice versa)."""
    entry = AuditLogEntry(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        actor_id=actor.id if actor is not None else None,
        actor_name_snapshot=actor.full_name if actor is not None else "System",
        changes=changes,
    )
    session.add(entry)
    await session.flush()
    return entry


async def list_entries(
    session: AsyncSession,
    entity_type: str | None = None,
    entity_id: uuid.UUID | None = None,
    actor_id: uuid.UUID | None = None,
    date_from: datetime | date | None = None,
    date_to: datetime | date | None = None,
    page: int = 1,
    page_size: int = 50,
) -> tuple[list[AuditLogEntry], int]:
    stmt = select(AuditLogEntry)

    if entity_type:
        stmt = stmt.where(AuditLogEntry.entity_type == entity_type)
    if entity_id:
        stmt = stmt.where(AuditLogEntry.entity_id == entity_id)
    if actor_id:
        stmt = stmt.where(AuditLogEntry.actor_id == actor_id)
    if date_from:
        stmt = stmt.where(AuditLogEntry.created_at >= date_from)
    if date_to:
        stmt = stmt.where(AuditLogEntry.created_at <= date_to)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await session.execute(count_stmt)).scalar_one()

    stmt = (
        stmt.order_by(AuditLogEntry.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await session.execute(stmt)
    return list(result.scalars().all()), total
