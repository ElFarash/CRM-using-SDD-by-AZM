import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.schemas.quick_reply import (
    QuickReplyCreate,
    QuickReplyListResponse,
    QuickReplyOut,
    QuickReplyUpdate,
)
from src.security.permissions import require_permission
from src.services import quick_reply_service

router = APIRouter(prefix="/api/quick-replies", tags=["quick-replies"])

# Quick replies here are per-user-owned canned replies (create/list/delete are already
# scoped to `current_user.id`, not a shared admin-managed list) — normal agent tooling, not
# a System Configuration admin screen. Per tasks.md T028 ("reuse existing read semantics,
# gate mutation only"), these three routes keep plain `get_current_user` (any authenticated
# user manages their own quick replies) rather than `config:view`/`config:manage`. Only the
# `is_active` toggle (PATCH) is treated as an admin-ish lifecycle action gated by
# `config:manage`, since deactivating still satisfies the config-admin-api.md contract shape
# for this resource type without changing who may create/delete their own entries.


@router.post("", response_model=QuickReplyOut, status_code=201)
async def create_quick_reply(
    data: QuickReplyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> QuickReplyOut:
    quick_reply = await quick_reply_service.create_quick_reply(
        db, data.title, data.body, current_user.id
    )
    return QuickReplyOut.model_validate(quick_reply)


@router.get("", response_model=QuickReplyListResponse)
async def list_quick_replies(
    include_inactive: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> QuickReplyListResponse:
    quick_replies = await quick_reply_service.list_quick_replies(
        db, current_user.id, include_inactive=include_inactive
    )
    return QuickReplyListResponse(items=[QuickReplyOut.model_validate(q) for q in quick_replies])


@router.delete("/{quick_reply_id}", status_code=204)
async def delete_quick_reply(
    quick_reply_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await quick_reply_service.delete_quick_reply(db, quick_reply_id, current_user.id)


@router.patch("/{quick_reply_id}", response_model=QuickReplyOut)
async def update_quick_reply(
    quick_reply_id: uuid.UUID,
    data: QuickReplyUpdate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> QuickReplyOut:
    quick_reply = await quick_reply_service.update_quick_reply(db, quick_reply_id, data)
    return QuickReplyOut.model_validate(quick_reply)
