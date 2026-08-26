import uuid
from datetime import datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.sla_policy import SlaPolicy
from src.schemas.sla_policy import SlaPolicyCreate, SlaPolicyUpdate

# Fallback used only if no policy row matches at all (research.md).
FALLBACK_RESPONSE_MINUTES = 480  # 8 business hours
FALLBACK_RESOLUTION_MINUTES = 1440  # 24 hours


async def get_matching_policy(
    session: AsyncSession, priority_id: uuid.UUID, category_id: uuid.UUID | None
) -> SlaPolicy | None:
    # Intentionally NOT filtered by is_active: a ticket created (or re-priced) while a policy
    # was active must keep using that policy's due-time targets going forward even if the
    # policy is later deactivated (FR-010 / spec.md User Story 3 Acceptance Scenario 3 —
    # already-open tickets keep the target that was active when they were created).
    if category_id:
        result = await session.execute(
            select(SlaPolicy).where(
                SlaPolicy.priority_id == priority_id, SlaPolicy.category_id == category_id
            )
        )
        exact = result.scalar_one_or_none()
        if exact:
            return exact

    result = await session.execute(
        select(SlaPolicy).where(
            SlaPolicy.priority_id == priority_id, SlaPolicy.category_id.is_(None)
        )
    )
    return result.scalar_one_or_none()


def calculate_due_times(
    created_at: datetime, policy: SlaPolicy | None
) -> tuple[datetime, datetime]:
    response_minutes = policy.response_minutes if policy else FALLBACK_RESPONSE_MINUTES
    resolution_minutes = policy.resolution_minutes if policy else FALLBACK_RESOLUTION_MINUTES
    return (
        created_at + timedelta(minutes=response_minutes),
        created_at + timedelta(minutes=resolution_minutes),
    )


async def list_policies(session: AsyncSession, include_inactive: bool = False) -> list[SlaPolicy]:
    stmt = select(SlaPolicy).options(selectinload(SlaPolicy.priority), selectinload(SlaPolicy.category))
    if not include_inactive:
        stmt = stmt.where(SlaPolicy.is_active.is_(True))
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def create_policy(session: AsyncSession, data: SlaPolicyCreate) -> SlaPolicy:
    policy = SlaPolicy(
        priority_id=data.priority_id,
        category_id=data.category_id,
        response_minutes=data.response_minutes,
        resolution_minutes=data.resolution_minutes,
    )
    session.add(policy)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A policy already exists for this priority/category combination.",
        )

    result = await session.execute(
        select(SlaPolicy)
        .options(selectinload(SlaPolicy.priority), selectinload(SlaPolicy.category))
        .where(SlaPolicy.id == policy.id)
    )
    return result.scalar_one()


async def _get_policy_or_404(session: AsyncSession, policy_id: uuid.UUID) -> SlaPolicy:
    result = await session.execute(
        select(SlaPolicy)
        .options(selectinload(SlaPolicy.priority), selectinload(SlaPolicy.category))
        .where(SlaPolicy.id == policy_id)
    )
    policy = result.scalar_one_or_none()
    if policy is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="SLA policy not found.")
    return policy


async def update_policy(session: AsyncSession, policy_id: uuid.UUID, data: SlaPolicyUpdate) -> SlaPolicy:
    policy = await _get_policy_or_404(session, policy_id)
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(policy, key, value)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A policy already exists for this priority/category combination.",
        )

    return await _get_policy_or_404(session, policy_id)
