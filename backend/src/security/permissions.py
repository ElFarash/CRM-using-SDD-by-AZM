from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.services import rbac_service


def require_permission(code: str):
    """FastAPI dependency factory — fail-closed permission gate (FR-013).

    Resolves the current user's permissions fresh from the DB (never cached/JWT-embedded,
    per FR-012) and denies with 403 on: missing permission, zero roles, or any resolution
    error. There is no code path that defaults to allow."""

    async def _check(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        try:
            permissions = await rbac_service.resolve_permissions(db, current_user)
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized."
            )

        if not permissions or code not in permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized."
            )

        return current_user

    return _check
