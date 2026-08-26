import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.schemas.notification import NotificationListResponse, NotificationOut, NotificationReadUpdate
from src.services import notification_service

# Notifications are a personal inbox scoped to current_user — no additional permission
# beyond authentication is required (FR-003 gap-check: not a shared/admin resource).
router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=NotificationListResponse)
async def list_notifications(
    unread_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NotificationListResponse:
    items, unread_count = await notification_service.list_for_user(db, current_user.id, unread_only)
    return NotificationListResponse(
        items=[NotificationOut.model_validate(n) for n in items], unread_count=unread_count
    )


@router.patch("/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: uuid.UUID,
    data: NotificationReadUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NotificationOut:
    notification = await notification_service.mark_read(
        db, notification_id, current_user.id, data.is_read
    )
    return NotificationOut.model_validate(notification)
