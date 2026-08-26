import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.sla_policy import SlaPolicyCreate, SlaPolicyListResponse, SlaPolicyOut, SlaPolicyUpdate
from src.security.permissions import require_permission
from src.services import sla_service

router = APIRouter(prefix="/api/sla-policies", tags=["sla-policies"])


@router.get("", response_model=SlaPolicyListResponse)
async def list_sla_policies(
    include_inactive: bool = False,
    _: User = Depends(require_permission("config:view")),
    db: AsyncSession = Depends(get_db),
) -> SlaPolicyListResponse:
    policies = await sla_service.list_policies(db, include_inactive=include_inactive)
    return SlaPolicyListResponse(items=[SlaPolicyOut.model_validate(p) for p in policies])


@router.post("", response_model=SlaPolicyOut, status_code=201)
async def create_sla_policy(
    data: SlaPolicyCreate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> SlaPolicyOut:
    policy = await sla_service.create_policy(db, data)
    return SlaPolicyOut.model_validate(policy)


@router.patch("/{policy_id}", response_model=SlaPolicyOut)
async def update_sla_policy(
    policy_id: uuid.UUID,
    data: SlaPolicyUpdate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> SlaPolicyOut:
    policy = await sla_service.update_policy(db, policy_id, data)
    return SlaPolicyOut.model_validate(policy)
