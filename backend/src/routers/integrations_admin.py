import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.integrations import (
    ApiKeyCreate,
    ApiKeyCreateOut,
    ApiKeyListResponse,
    ApiKeyOut,
    ApiKeyUpdate,
    ErpSyncRunListResponse,
    ErpSyncRunOut,
    WebhookDeliveryListResponse,
    WebhookDeliveryOut,
    WebhookRegistrationCreate,
    WebhookRegistrationListResponse,
    WebhookRegistrationOut,
    WebhookRegistrationUpdate,
)
from src.security.permissions import require_permission
from src.services import api_key_service, erp_sync_service, webhook_service

router = APIRouter(tags=["integrations-admin"])


# --- API Keys — base path /api/api-keys (T013) ---


@router.get("/api/api-keys", response_model=ApiKeyListResponse)
async def list_api_keys(
    _: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyListResponse:
    keys = await api_key_service.list_keys(db)
    return ApiKeyListResponse(items=[ApiKeyOut.model_validate(k) for k in keys])


@router.post("/api/api-keys", response_model=ApiKeyCreateOut, status_code=status.HTTP_201_CREATED)
async def create_api_key(
    data: ApiKeyCreate,
    current_user: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyCreateOut:
    key, token = await api_key_service.issue(db, data.name, current_user)
    return ApiKeyCreateOut(
        id=key.id,
        name=key.name,
        key_prefix=key.key_prefix,
        is_active=key.is_active,
        last_used_at=key.last_used_at,
        created_at=key.created_at,
        token=token,
    )


@router.patch("/api/api-keys/{key_id}", response_model=ApiKeyOut)
async def revoke_api_key(
    key_id: uuid.UUID,
    data: ApiKeyUpdate,
    current_user: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyOut:
    key = await api_key_service.revoke(db, key_id, current_user)
    return ApiKeyOut.model_validate(key)


# --- ERP Sync — base path /api/erp-sync-runs (T022, sequenced after T013) ---


@router.post("/api/erp-sync-runs", response_model=ErpSyncRunOut, status_code=status.HTTP_202_ACCEPTED)
async def trigger_erp_sync(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ErpSyncRunOut:
    run = await erp_sync_service.start_run(db, current_user)
    background_tasks.add_task(erp_sync_service.run_sync, run.id)
    return ErpSyncRunOut.model_validate(run)


@router.get("/api/erp-sync-runs", response_model=ErpSyncRunListResponse)
async def list_erp_sync_runs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ErpSyncRunListResponse:
    runs, total = await erp_sync_service.list_runs(db, page=page, page_size=page_size)
    return ErpSyncRunListResponse(items=[ErpSyncRunOut.model_validate(r) for r in runs], total=total)


@router.get("/api/erp-sync-runs/{run_id}", response_model=ErpSyncRunOut)
async def get_erp_sync_run(
    run_id: uuid.UUID,
    _: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> ErpSyncRunOut:
    run = await erp_sync_service.get_run_by_id(db, run_id)
    return ErpSyncRunOut.model_validate(run)


# --- Webhooks — base path /api/webhooks (T030, sequenced after T022) ---


@router.get("/api/webhooks", response_model=WebhookRegistrationListResponse)
async def list_webhooks(
    _: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> WebhookRegistrationListResponse:
    registrations = await webhook_service.list_registrations(db)
    return WebhookRegistrationListResponse(
        items=[WebhookRegistrationOut.model_validate(r) for r in registrations]
    )


@router.post("/api/webhooks", response_model=WebhookRegistrationOut, status_code=status.HTTP_201_CREATED)
async def create_webhook(
    data: WebhookRegistrationCreate,
    current_user: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> WebhookRegistrationOut:
    registration = await webhook_service.register(db, data.target_url, data.event_types, current_user)
    return WebhookRegistrationOut.model_validate(registration)


@router.patch("/api/webhooks/{webhook_id}", response_model=WebhookRegistrationOut)
async def update_webhook(
    webhook_id: uuid.UUID,
    data: WebhookRegistrationUpdate,
    current_user: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> WebhookRegistrationOut:
    registration = await webhook_service.update_registration(
        db, webhook_id, data.is_active, data.event_types, current_user
    )
    return WebhookRegistrationOut.model_validate(registration)


@router.get("/api/webhooks/{webhook_id}/deliveries", response_model=WebhookDeliveryListResponse)
async def list_webhook_deliveries(
    webhook_id: uuid.UUID,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _: User = Depends(require_permission("integrations:manage")),
    db: AsyncSession = Depends(get_db),
) -> WebhookDeliveryListResponse:
    deliveries, total = await webhook_service.list_deliveries(db, webhook_id, page=page, page_size=page_size)
    return WebhookDeliveryListResponse(
        items=[WebhookDeliveryOut.model_validate(d) for d in deliveries], total=total
    )
