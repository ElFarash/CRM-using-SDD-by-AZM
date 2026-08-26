import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.rbac import (
    PermissionListResponse,
    PermissionOut,
    RoleCreate,
    RoleListResponse,
    RoleOut,
    RoleUpdate,
    UserRoleAssignmentUpdate,
)
from src.security.permissions import require_permission
from src.services import rbac_service

router = APIRouter(tags=["roles"])


@router.get("/api/roles", response_model=RoleListResponse)
async def list_roles(
    _: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> RoleListResponse:
    roles = await rbac_service.list_roles(db)
    return RoleListResponse(items=[RoleOut.model_validate(r) for r in roles])


@router.post("/api/roles", response_model=RoleOut, status_code=201)
async def create_role(
    data: RoleCreate,
    _: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> RoleOut:
    role = await rbac_service.create_role(db, data.name, data.description, data.permission_ids)
    return RoleOut.model_validate(role)


@router.patch("/api/roles/{role_id}", response_model=RoleOut)
async def update_role(
    role_id: uuid.UUID,
    data: RoleUpdate,
    _: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> RoleOut:
    role = await rbac_service.update_role(
        db, role_id, data.name, data.description, data.is_active, data.permission_ids
    )
    return RoleOut.model_validate(role)


@router.get("/api/permissions", response_model=PermissionListResponse)
async def list_permissions(
    _: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> PermissionListResponse:
    permissions = await rbac_service.list_permissions(db)
    return PermissionListResponse(items=[PermissionOut.model_validate(p) for p in permissions])


@router.get("/api/users/{user_id}/roles", response_model=RoleListResponse)
async def get_user_roles(
    user_id: uuid.UUID,
    _: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> RoleListResponse:
    roles = await rbac_service.get_user_roles(db, user_id)
    return RoleListResponse(items=[RoleOut.model_validate(r) for r in roles])


@router.put("/api/users/{user_id}/roles", response_model=RoleListResponse)
async def put_user_roles(
    user_id: uuid.UUID,
    data: UserRoleAssignmentUpdate,
    current_user: User = Depends(require_permission("roles:manage")),
    db: AsyncSession = Depends(get_db),
) -> RoleListResponse:
    roles = await rbac_service.assign_roles_to_user(db, user_id, data.role_ids, current_user.id)
    return RoleListResponse(items=[RoleOut.model_validate(r) for r in roles])
