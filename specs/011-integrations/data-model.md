# Phase 1 Data Model: Integrations

All new/altered tables ship in a single migration, `0010_integrations.py`, chained after
`0009_security_administration.py`. All PKs are UUIDs, consistent with every existing model.

## New Entities

### `ApiKey`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `name` | String(100), not null | admin-chosen label, e.g. "Partner Sync Bot" |
| `key_hash` | String(64), unique, not null | `sha256(token).hexdigest()` — see research.md |
| `key_prefix` | String(8), not null | first chars of the generated token, for display in the key list without re-exposing the secret |
| `is_active` | Boolean, not null, default `true` | revocation flag (FR-003) |
| `last_used_at` | Timestamp, nullable | updated on each successful authenticated request |
| `created_by_user_id` | UUID FK → `users.id`, nullable, `ON DELETE SET NULL` | which admin issued it |
| `created_at` | Timestamp, not null | |

### `WebhookRegistration`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `target_url` | String(2048), not null | |
| `event_types` | ARRAY(String), not null | subset of `ticket.created`, `ticket.closed`, `ticket.escalated` |
| `is_active` | Boolean, not null, default `true` | disabling stops new deliveries (FR-017) without deleting delivery history |
| `created_by_user_id` | UUID FK → `users.id`, nullable, `ON DELETE SET NULL` | |
| `created_at` | Timestamp, not null | |

### `WebhookDelivery`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `webhook_registration_id` | UUID FK → `webhook_registrations.id`, not null, `ON DELETE CASCADE` | |
| `event_type` | String(50), not null | |
| `ticket_id` | UUID, not null | not a FK — mirrors `AuditLogEntry.entity_id`'s pattern so a delivery record referencing a later-deleted ticket still displays |
| `payload` | JSON, not null | the exact body sent/to-be-sent |
| `status` | String(20), not null, default `pending` | `pending`, `delivered`, `retry_due`, `failed` |
| `attempt_count` | Integer, not null, default `0` | |
| `last_attempted_at` | Timestamp, nullable | |
| `next_retry_at` | Timestamp, nullable | drives the dispatcher's polling query when `status = retry_due` |
| `last_response_status` | Integer, nullable | HTTP status code of the most recent attempt, if any response was received |
| `last_error` | String(500), nullable | short error description for the delivery log (FR-016) |
| `created_at` | Timestamp, not null | |

### `ErpSyncRun`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `status` | String(20), not null | `running`, `succeeded`, `failed` |
| `started_at` | Timestamp, not null | |
| `finished_at` | Timestamp, nullable | |
| `created_count` | Integer, not null, default `0` | |
| `updated_count` | Integer, not null, default `0` | |
| `skipped_count` | Integer, not null, default `0` | |
| `errors` | JSON, nullable | list of `{source_record_id, reason}` for skipped records (FR-011) |
| `triggered_by_user_id` | UUID FK → `users.id`, nullable, `ON DELETE SET NULL` | |

## Altered Entities

### `customers` (existing table)

Two new nullable columns:

- `external_source_id VARCHAR(100) NULL` — the ERP source's identifier for this customer;
  `NULL` for customers created directly in the CRM (not ERP-linked). Indexed for the
  create-vs-update lookup on every sync run.
- `last_synced_at TIMESTAMPTZ NULL` — set on every sync run that touches this record;
  `NULL` for non-ERP customers, doubling as the "is this an ERP-sourced customer" display
  flag (FR-010) alongside `external_source_id IS NOT NULL`.

No other columns change. No FK relationship — `external_source_id` is a plain string matched
against the mock ERP source's own identifiers, not a foreign key into another table.

## Relationships

```
ApiKey ──(created_by_user_id, nullable)── User

WebhookRegistration ──< WebhookDelivery (webhook_registration_id, cascade delete)

WebhookDelivery ──(ticket_id, not a real FK)── Ticket

ErpSyncRun ──(triggered_by_user_id, nullable)── User

Customer ──(external_source_id, plain string, not a FK)── [external ERP source record]
```

## Validation Rules (from spec.md Functional Requirements)

- **FR-004 / fail-closed API auth**: `require_api_key()` rejects (401) when the
  `Authorization` header is missing, the presented key's hash matches no active `ApiKey`
  row, or the matched row's `is_active` is `false`. Mirrors Phase 9's fail-closed philosophy
  for `require_permission`.
- **FR-006 / rate limiting**: enforced per `ApiKey.id` in `rate_limit_service`, independent of
  DB state (in-process counter) — a 429 response, not a DB-layer rule.
- **FR-009 / upsert semantics**: `erp_sync_service` looks up by `external_source_id` before
  deciding create vs. update — never matches on name/email alone (avoids accidentally
  merging an unrelated manually-created customer with the same name into an ERP record).
- **FR-012 / no partial overwrite on failure**: each source record is upserted in its own
  transaction/flush; a failure partway through the batch leaves already-processed records
  committed and simply stops/skips the rest, recorded in `ErpSyncRun.errors` — it does not
  roll back records already successfully written earlier in the same run.
- **FR-015 / bounded retry**: `WebhookDelivery.attempt_count >= settings.webhook_max_retries`
  transitions `status` to `failed` permanently; the dispatcher's polling query only selects
  `status IN (pending, retry_due)`, so a `failed` row is never retried again.

## State Transitions

- **ApiKey**: `active → revoked` (one-way; no "un-revoke" — issuing a new key is the
  supported path if access needs to be restored, keeping revocation unambiguous).
- **WebhookRegistration**: `active ⇄ inactive`, reversible (re-enabling resumes future
  deliveries; it does not retroactively deliver events missed while inactive).
- **WebhookDelivery**: `pending → delivered` (success) or `pending → retry_due → ... →
  delivered` or `... → failed` (terminal, after `webhook_max_retries` attempts).
- **ErpSyncRun**: `running → succeeded` or `running → failed` (terminal in both cases; a new
  trigger always creates a new `ErpSyncRun` row, never resumes a prior one).
