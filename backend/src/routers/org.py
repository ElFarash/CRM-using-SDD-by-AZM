import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.org import OrgItemCreate, OrgItemOut, OrgItemUpdate, OrgListResponse
from src.security.permissions import require_permission
from src.services import org_service

router = APIRouter(prefix="/api/org", tags=["org"])


@router.get("/departments", response_model=OrgListResponse)
async def get_departments(
    include_inactive: bool = False,
    _: User = Depends(require_permission("config:view")),
    db: AsyncSession = Depends(get_db),
) -> OrgListResponse:
    departments = await org_service.list_departments(db, include_inactive=include_inactive)
    return OrgListResponse(items=[OrgItemOut.model_validate(d) for d in departments])


@router.post("/departments", response_model=OrgItemOut, status_code=201)
async def create_department(
    data: OrgItemCreate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> OrgItemOut:
    department = await org_service.create_department(db, data.name, data.code)
    return OrgItemOut.model_validate(department)


@router.patch("/departments/{department_id}", response_model=OrgItemOut)
async def update_department(
    department_id: uuid.UUID,
    data: OrgItemUpdate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> OrgItemOut:
    department = await org_service.update_department(db, department_id, data)
    return OrgItemOut.model_validate(department)


@router.get("/branches", response_model=OrgListResponse)
async def get_branches(
    include_inactive: bool = False,
    _: User = Depends(require_permission("config:view")),
    db: AsyncSession = Depends(get_db),
) -> OrgListResponse:
    branches = await org_service.list_branches(db, include_inactive=include_inactive)
    return OrgListResponse(items=[OrgItemOut.model_validate(b) for b in branches])


@router.post("/branches", response_model=OrgItemOut, status_code=201)
async def create_branch(
    data: OrgItemCreate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> OrgItemOut:
    branch = await org_service.create_branch(db, data.name, data.code)
    return OrgItemOut.model_validate(branch)


@router.patch("/branches/{branch_id}", response_model=OrgItemOut)
async def update_branch(
    branch_id: uuid.UUID,
    data: OrgItemUpdate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> OrgItemOut:
    branch = await org_service.update_branch(db, branch_id, data)
    return OrgItemOut.model_validate(branch)
