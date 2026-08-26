from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.security.permissions import require_permission
from src.schemas.user import UserListResponse, UserRefOut
from src.services import user_service

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("", response_model=UserListResponse)
async def list_users(
    active_only: bool = True,
    _: User = Depends(require_permission("users:read")),
    db: AsyncSession = Depends(get_db),
) -> UserListResponse:
    users = await user_service.list_users(db, active_only=active_only)
    return UserListResponse(items=[UserRefOut.model_validate(u) for u in users])
