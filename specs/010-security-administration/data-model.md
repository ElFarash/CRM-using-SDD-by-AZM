# Phase 1 Data Model: Security & Administration

All new/altered tables ship in a single migration, `0009_security_administration.py`,
chained after `0008_customer_portal.py`. All PKs are UUIDs, consistent with every existing
model in the codebase.

## New Entities

### `Permission`

System-seeded, read-only via API (no create/update/delete endpoint — per research.md,
permissions are not admin-creatable).

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `code` | String, unique, not null | e.g. `tickets:delete`, `roles:manage` — the value `require_permission(code)` checks against |
| `description` | String, not null | human-readable, shown in the role-edit UI |

### `Role`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `name` | String, unique, not null | e.g. "Admin", "Supervisor", "Agent" |
| `description` | String, nullable | |
| `is_active` | Boolean, not null, default `true` | deactivated roles are not assignable to new users but remain on existing assignments (consistent with the `is_active` pattern used elsewhere in this phase) |
| `created_at`, `updated_at` | Timestamp | |

### `RolePermission` (junction)

| Column | Type | Notes |
|---|---|---|
| `role_id` | UUID FK → `roles.id`, `ON DELETE CASCADE` | part of composite PK |
| `permission_id` | UUID FK → `permissions.id`, `ON DELETE CASCADE` | part of composite PK |

Composite PK `(role_id, permission_id)`.

### `UserRole` (junction)

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID FK → `users.id`, `ON DELETE CASCADE` | part of composite PK |
| `role_id` | UUID FK → `roles.id`, `ON DELETE CASCADE` | part of composite PK |

Composite PK `(user_id, role_id)`. A user with zero rows here has zero permissions
(fail-closed by construction, not just by dependency logic).

### `AuditLogEntry`

Immutable — no update/delete endpoint, only insert (via `audit_service.log`) and read (via
`GET /api/audit-log`).

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `entity_type` | String, not null | one of `ticket`, `customer`, `user`, `kb_article` |
| `entity_id` | UUID, not null | not a FK — the referenced row may be deleted (FR-007); index on `(entity_type, entity_id)` for lookups |
| `action` | String, not null | `create`, `update`, `delete` |
| `actor_id` | UUID FK → `users.id`, nullable, `ON DELETE SET NULL` | |
| `actor_name_snapshot` | String, not null | copied from `actor.full_name` at write time; survives actor deletion per Edge Cases |
| `changes` | JSON, nullable | `{"field_name": {"before": ..., "after": ...}}`; null for `create`/`delete` where the whole record is the "change" (full snapshot not stored — POC scope per research.md) |
| `created_at` | Timestamp, not null, indexed | drives date-range filtering (FR-008) |

## Altered Entities

Each gains one column, `is_active BOOLEAN NOT NULL DEFAULT true`, via the same migration:

- `ticket_categories`
- `ticket_priorities`
- `sla_policies`
- `quick_replies`
- `departments`
- `branches`

No other columns change. Existing FKs from `tickets`/`customers`/`users`/etc. into these
tables are untouched — deactivation is enforced at the selection-query level
(`WHERE is_active`), not via FK constraints.

`users` gains a relationship (not a column): `roles` via the `user_roles` junction,
`SQLAlchemy relationship(secondary=user_roles, ...)`.

## Relationships

```
User ──< UserRole >── Role ──< RolePermission >── Permission

User ──< AuditLogEntry (actor_id, nullable)

Ticket/Customer/User/Article ──(entity_type + entity_id, not a real FK)── AuditLogEntry
```

## Validation Rules (from spec.md Functional Requirements)

- **FR-005 / self-lockout guard**: On `Role` update (removing permissions) or `UserRole`
  deletion, if the change would result in zero active users holding `roles:manage`, the
  operation MUST be rejected with a 409/422 — enforced in `rbac_service.py`, not at the DB
  layer (requires a cross-table count query).
- **FR-013 / fail-closed**: `require_permission` denies (403) on: no matching permission,
  zero roles, or any exception during resolution. Never allows on error.
- **FR-010**: Config item selection endpoints/dropdowns MUST filter `WHERE is_active = true`;
  edit/detail views for existing records MUST NOT filter, so historical records display
  correctly regardless of the referenced item's current `is_active` state.
- **FR-007**: `AuditLogEntry.entity_id` is a plain UUID column (not a FK) specifically so a
  deleted entity's audit trail is retrievable after the row is gone; `actor_name_snapshot` is
  copied (not joined) for the same reason on the actor side.

## State Transitions

- **Role**: `active → inactive` (deactivate) is reversible (`inactive → active`); no other
  states. Deactivating a role does not remove existing `UserRole` assignments — an affected
  user simply stops gaining that role's permissions (since permission resolution should only
  count active roles — `rbac_service` filters `Role.is_active` when resolving a user's
  effective permission set).
- **Config items** (`TicketCategory`, `TicketPriority`, `SlaPolicy`, `QuickReply`,
  `Department`, `Branch`): same `active ⇄ inactive` pattern, reversible, no other states.
- **AuditLogEntry**: append-only, no transitions.
