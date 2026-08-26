# Phase 0 Data Model: Foundation

Derived from spec.md Key Entities, refined with research.md decisions. All tables are created
via an Alembic migration (Constitution VI) — none pre-exist.

## User

Represents a person who can sign in to the CRM.

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `email` | string, unique | Required; used as sign-in identifier; validated email format |
| `full_name` | string | Required |
| `password_hash` | string | Required; never exposed in any API response |
| `is_active` | boolean | Default `true`; inactive users MUST be denied sign-in (Edge Case) |
| `preferred_language` | enum(`en`, `ar`) | Default `en`; persists FR-007 |
| `department_id` | UUID (FK → `departments.id`), nullable | Optional scope, per Constitution IV |
| `branch_id` | UUID (FK → `branches.id`), nullable | Optional scope, per Constitution IV |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Validation rules**: `email` must be unique and well-formed; `password_hash` is never null for
an active account; sign-in MUST be rejected if `is_active` is `false` (Edge Case: deactivated
account).

**State transitions**: none beyond `is_active` toggling (not exposed via API in this phase —
managed only via seed/direct setup until a later phase's user-management UI exists).

## Department

First-class organizational unit (Constitution IV), referenceable by any future entity.

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string, unique | Required (FR-008) |
| `code` | string, unique | Required short identifier for cross-referencing |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Relationships**: Referenced by `User.department_id` in this phase; referenced by other
domain entities (customers, tickets, etc.) in later phases.

## Branch

First-class organizational location (Constitution IV), referenceable by any future entity.

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string, unique | Required (FR-009) |
| `code` | string, unique | Required short identifier for cross-referencing |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Relationships**: Referenced by `User.branch_id` in this phase; referenced by other domain
entities in later phases. No hierarchical link to `Department` is assumed in this phase (see
spec.md Assumptions) — both are independent, optional scoping attributes.

## Notes

- No CRUD write endpoints for `Department`/`Branch` in this phase — records are only
  read via API; creation happens via the initial migration/seed data or direct DB setup, per
  spec.md's explicit deferral of the admin UI to a later phase.
- `password_hash` MUST be excluded from every Pydantic response schema — only internal
  service/model code ever touches it.
