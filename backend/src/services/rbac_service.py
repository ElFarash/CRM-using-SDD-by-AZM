import uuid

from fastapi import HTTPException, status
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.rbac import Permission, Role, role_permissions, user_roles
from src.models.user import User

ROLES_MANAGE_CODE = "roles:manage"


async def resolve_permissions(session: AsyncSession, user: User) -> set[str]:
    """Resolve the union of permission codes granted by `user`'s currently-active roles.

    Never cached — must be called fresh on every request (FR-012). Only active roles
    contribute permissions (data-model.md state transitions). A user with zero role
    assignments resolves to an empty set (fail-closed by construction)."""
    stmt = (
        select(Permission.code)
        .distinct()
        .select_from(user_roles)
        .join(Role, Role.id == user_roles.c.role_id)
        .join(role_permissions, role_permissions.c.role_id == Role.id)
        .join(Permission, Permission.id == role_permissions.c.permission_id)
        .where(user_roles.c.user_id == user.id, Role.is_active.is_(True))
    )
    result = await session.execute(stmt)
    return set(result.scalars().all())


async def list_permissions(session: AsyncSession) -> list[Permission]:
    result = await session.execute(select(Permission).order_by(Permission.code))
    return list(result.scalars().all())


async def list_roles(session: AsyncSession) -> list[Role]:
    result = await session.execute(
        select(Role).options(selectinload(Role.permissions)).order_by(Role.name)
    )
    return list(result.scalars().all())


async def get_role_by_id(session: AsyncSession, role_id: uuid.UUID) -> Role:
    result = await session.execute(
        select(Role).options(selectinload(Role.permissions)).where(Role.id == role_id)
    )
    role = result.scalar_one_or_none()
    if role is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Role not found.")
    return role


async def _get_permissions_by_ids(session: AsyncSession, permission_ids: list[uuid.UUID]) -> list[Permission]:
    if not permission_ids:
        return []
    result = await session.execute(select(Permission).where(Permission.id.in_(permission_ids)))
    permissions = list(result.scalars().all())
    if len(permissions) != len(set(permission_ids)):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="One or more permission_ids are invalid.")
    return permissions


async def create_role(
    session: AsyncSession, name: str, description: str | None, permission_ids: list[uuid.UUID]
) -> Role:
    existing = await session.execute(
        select(Role).where(Role.name == name.strip(), Role.is_active.is_(True))
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="An active role with this name already exists.",
        )

    permissions = await _get_permissions_by_ids(session, permission_ids)
    role = Role(name=name.strip(), description=description, is_active=True)
    role.permissions = permissions
    session.add(role)
    await session.commit()
    return await get_role_by_id(session, role.id)


async def _count_active_users_with_permission(session: AsyncSession, permission_code: str) -> int:
    stmt = (
        select(func.count(distinct(user_roles.c.user_id)))
        .select_from(user_roles)
        .join(Role, Role.id == user_roles.c.role_id)
        .join(role_permissions, role_permissions.c.role_id == Role.id)
        .join(Permission, Permission.id == role_permissions.c.permission_id)
        .join(User, User.id == user_roles.c.user_id)
        .where(
            Role.is_active.is_(True),
            Permission.code == permission_code,
            User.is_active.is_(True),
        )
    )
    result = await session.execute(stmt)
    return result.scalar_one()


async def _would_leave_zero_roles_manage_holders(
    session: AsyncSession,
    *,
    excluded_role_id: uuid.UUID | None = None,
    role_becomes_inactive_or_loses_permission: bool = False,
) -> bool:
    """FR-005 self-lockout guard: counts active users holding `roles:manage` via any role
    OTHER than the one being changed, then adds back the changed role's holders only if it
    will still grant `roles:manage` after the change. Returns True if the resulting count
    would be zero."""
    stmt = (
        select(func.count(distinct(user_roles.c.user_id)))
        .select_from(user_roles)
        .join(Role, Role.id == user_roles.c.role_id)
        .join(role_permissions, role_permissions.c.role_id == Role.id)
        .join(Permission, Permission.id == role_permissions.c.permission_id)
        .join(User, User.id == user_roles.c.user_id)
        .where(
            Role.is_active.is_(True),
            Permission.code == ROLES_MANAGE_CODE,
            User.is_active.is_(True),
        )
    )
    if excluded_role_id is not None and role_becomes_inactive_or_loses_permission:
        stmt = stmt.where(Role.id != excluded_role_id)

    result = await session.execute(stmt)
    return result.scalar_one() == 0


async def update_role(
    session: AsyncSession,
    role_id: uuid.UUID,
    name: str | None,
    description: str | None,
    is_active: bool | None,
    permission_ids: list[uuid.UUID] | None,
) -> Role:
    role = await get_role_by_id(session, role_id)

    will_lose_roles_manage = False
    current_codes = {p.code for p in role.permissions}
    new_codes = current_codes
    if permission_ids is not None:
        new_permissions = await _get_permissions_by_ids(session, permission_ids)
        new_codes = {p.code for p in new_permissions}
    new_is_active = role.is_active if is_active is None else is_active

    if ROLES_MANAGE_CODE in current_codes and (
        ROLES_MANAGE_CODE not in new_codes or not new_is_active
    ):
        will_lose_roles_manage = True

    if will_lose_roles_manage:
        zero_left = await _would_leave_zero_roles_manage_holders(
            session, excluded_role_id=role.id, role_becomes_inactive_or_loses_permission=True
        )
        if zero_left:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This change would leave no active user able to manage roles and permissions.",
            )

    if name is not None:
        role.name = name.strip()
    if description is not None:
        role.description = description
    if is_active is not None:
        role.is_active = is_active
    if permission_ids is not None:
        role.permissions = await _get_permissions_by_ids(session, permission_ids)

    await session.commit()
    return await get_role_by_id(session, role.id)


async def get_user_roles(session: AsyncSession, user_id: uuid.UUID) -> list[Role]:
    result = await session.execute(
        select(Role)
        .options(selectinload(Role.permissions))
        .join(user_roles, user_roles.c.role_id == Role.id)
        .where(user_roles.c.user_id == user_id)
        .order_by(Role.name)
    )
    return list(result.scalars().all())


async def assign_roles_to_user(
    session: AsyncSession, target_user_id: uuid.UUID, role_ids: list[uuid.UUID], acting_user_id: uuid.UUID
) -> list[Role]:
    result = await session.execute(select(User).where(User.id == target_user_id))
    target_user = result.scalar_one_or_none()
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    new_roles = []
    if role_ids:
        role_result = await session.execute(select(Role).where(Role.id.in_(role_ids)))
        new_roles = list(role_result.scalars().all())
        if len(new_roles) != len(set(role_ids)):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="One or more role_ids are invalid."
            )

    new_role_codes: set[str] = set()
    for role in new_roles:
        if role.is_active:
            for permission in role.permissions:
                new_role_codes.add(permission.code)

    target_will_have_roles_manage = ROLES_MANAGE_CODE in new_role_codes

    # Would this reassignment leave zero active users (system-wide) holding roles:manage?
    # Compute the count excluding the target user's current contribution, then add back
    # whether the target user will still hold it after this change.
    stmt = (
        select(func.count(distinct(user_roles.c.user_id)))
        .select_from(user_roles)
        .join(Role, Role.id == user_roles.c.role_id)
        .join(role_permissions, role_permissions.c.role_id == Role.id)
        .join(Permission, Permission.id == role_permissions.c.permission_id)
        .join(User, User.id == user_roles.c.user_id)
        .where(
            Role.is_active.is_(True),
            Permission.code == ROLES_MANAGE_CODE,
            User.is_active.is_(True),
            user_roles.c.user_id != target_user_id,
        )
    )
    other_holders_result = await session.execute(stmt)
    other_holders = other_holders_result.scalar_one()

    if other_holders == 0 and not target_will_have_roles_manage and target_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This change would leave no active user able to manage roles and permissions.",
        )

    target_user.roles = new_roles
    await session.commit()

    return await get_user_roles(session, target_user_id)
