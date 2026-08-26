import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.user import User
from src.schemas.auth import UserOut
from src.security.hashing import verify_password
from src.security.jwt import create_access_token
from src.services import rbac_service


class InvalidCredentialsError(Exception):
    pass


async def authenticate(session: AsyncSession, email: str, password: str) -> tuple[str, int, User]:
    result = await session.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user is None or not user.is_active or not verify_password(password, user.password_hash):
        raise InvalidCredentialsError()

    token, expires_in = create_access_token(subject=str(user.id))
    return token, expires_in, user


async def build_user_out(session: AsyncSession, user: User) -> UserOut:
    """Builds `UserOut` with `roles`/`permissions` resolved live from the DB — never cached
    in the JWT or session (FR-012). `UserOut.model_validate(user)` alone cannot populate
    these fields correctly: `permissions` has no corresponding ORM attribute, and `roles` is
    a list of `Role` objects, not `list[str]`."""
    active_roles = await rbac_service.get_user_roles(session, user.id)
    active_roles = [r for r in active_roles if r.is_active]
    resolved_permissions = await rbac_service.resolve_permissions(session, user)

    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        preferred_language=user.preferred_language,
        roles=[r.name for r in active_roles],
        permissions=sorted(resolved_permissions),
    )


async def get_user_by_id(session: AsyncSession, user_id: str) -> User | None:
    result = await session.execute(select(User).where(User.id == uuid.UUID(user_id)))
    return result.scalar_one_or_none()


async def update_preferred_language(session: AsyncSession, user: User, language: str) -> User:
    user.preferred_language = language
    await session.commit()
    await session.refresh(user)
    return user
