# Contract: Audit Log API

Base path: `/api/audit-log`.

## `GET /api/audit-log`

- **Permission**: `audit:view`
- **Query params** (all optional, combinable):
  - `entity_type`: one of `ticket`, `customer`, `user`, `kb_article`
  - `entity_id`: UUID — scope to one specific record's history
  - `actor_id`: UUID
  - `date_from`, `date_to`: ISO date/datetime — filters on `created_at`
  - `page`, `page_size`: standard pagination, matching the existing list-endpoint convention
    used by `tickets`/`customers`
- **Response 200**: `AuditLogListResponse` —
  `{ "items": [AuditLogEntryOut, ...], "total": int }`
  - `AuditLogEntryOut`: `{ id, entity_type, entity_id, action, actor_id, actor_name_snapshot, changes, created_at }`
- **Errors**: 403 if the acting user lacks `audit:view` (FR-008's access restriction).

No create/update/delete endpoints — entries are written exclusively by
`audit_service.log(...)` called from within `ticket_service`, `customer_service`,
`user_service`, and `article_service` write paths, never directly by a router.
