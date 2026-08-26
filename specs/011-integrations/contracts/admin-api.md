# Contract: Integrations Admin API (JWT + RBAC authenticated)

All endpoints require `Depends(get_current_user)` plus
`require_permission("integrations:manage")` unless noted. Standard internal JSON API,
consistent with Phase 9's `roles.py`/`audit_log.py` conventions.

## API Keys — base path `/api/api-keys`

### `GET /api/api-keys`
- **Response 200**: `{ "items": [ApiKeyOut, ...] }` —
  `ApiKeyOut: { id, name, key_prefix, is_active, last_used_at, created_at }` (never
  `key_hash`, never the original plaintext).

### `POST /api/api-keys`
- **Request**: `{ name }`
- **Response 201**: `{ id, name, key_prefix, is_active, created_at, token }` — `token` is the
  **only time** the raw key is ever returned; not retrievable afterward (FR-001).

### `PATCH /api/api-keys/{id}`
- **Request**: `{ is_active: false }` — revocation only; there is no "re-activate" (see
  data-model.md's `ApiKey` state transition note).
- **Response 200**: `ApiKeyOut`

## Webhooks — base path `/api/webhooks`

### `GET /api/webhooks`
- **Response 200**: `{ "items": [WebhookRegistrationOut, ...] }` —
  `{ id, target_url, event_types, is_active, created_at }`

### `POST /api/webhooks`
- **Request**: `{ target_url, event_types: ["ticket.created" | "ticket.closed" |
  "ticket.escalated", ...] }`
- **Response 201**: `WebhookRegistrationOut`

### `PATCH /api/webhooks/{id}`
- **Request**: `{ is_active?: bool, event_types?: [...] }`
- **Response 200**: `WebhookRegistrationOut`

### `GET /api/webhooks/{id}/deliveries`
- **Query params**: `page`, `page_size`
- **Response 200**: `{ "items": [WebhookDeliveryOut, ...], "total": int }` —
  `{ id, event_type, ticket_id, status, attempt_count, last_attempted_at,
  last_response_status, last_error, created_at }` (FR-016)

## ERP Sync — base path `/api/erp-sync-runs`

### `POST /api/erp-sync-runs`
- **Request**: none (triggers a run against `settings.erp_source_url`)
- **Response 202**: `ErpSyncRunOut` with `status: "running"` — the sync executes as a
  background task; the frontend polls `GET /api/erp-sync-runs/{id}` for completion
  (consistent with this being a manual, on-demand batch operation, not a fire-and-forget with
  no visibility).

### `GET /api/erp-sync-runs`
- **Query params**: `page`, `page_size`
- **Response 200**: `{ "items": [ErpSyncRunOut, ...], "total": int }` —
  `{ id, status, started_at, finished_at, created_count, updated_count, skipped_count,
  errors }` (FR-011)

### `GET /api/erp-sync-runs/{id}`
- **Response 200**: `ErpSyncRunOut`
