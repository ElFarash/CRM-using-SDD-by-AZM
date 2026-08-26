# Phase 5 Data Model: SLA & Automation

Derived from spec.md Key Entities, refined with research.md decisions. Two new tables plus
additive columns on two existing tables, all via one new Alembic migration (Constitution VI).

## SlaPolicy

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `priority_id` | UUID (FK → `ticket_priorities.id`), not null | Required (FR-001) |
| `category_id` | UUID (FK → `ticket_categories.id`), nullable | Optional narrowing; `NULL` = applies to all categories at this priority (research.md) |
| `response_minutes` | integer | Required, > 0 |
| `resolution_minutes` | integer | Required, > 0 |
| `created_at` | timestamp | Server-set on insert |

**Validation rules**: `(priority_id, category_id)` MUST be unique (including the `NULL`
category case) — at most one policy per priority-only or priority+category combination.
`resolution_minutes` SHOULD be ≥ `response_minutes` (a resolution target shorter than the
response target would be nonsensical) — enforced as a validation check at creation, not a DB
constraint, per Constitution II (simplest sufficient enforcement point).

**Notes**: create/list only in this phase (spec.md Assumptions: "simple table, no visual rule
builder yet") — no update/delete endpoint required.

## Ticket (extended — no new table)

| New Field | Type | Rules |
|---|---|---|
| `response_due_at` | timestamp, nullable | Calculated at creation via `sla_service` (FR-002); recalculated on priority change (FR-003) |
| `resolution_due_at` | timestamp, nullable | Same as above |

## Department (extended — no new table)

| New Field | Type | Rules |
|---|---|---|
| `last_round_robin_user_id` | UUID (FK → `users.id`), nullable | Rotation cursor (research.md); `NULL` until the department's first auto-assignment |

## Notification

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `recipient_id` | UUID (FK → `users.id`), not null | The agent this notification is for |
| `type` | enum(`assignment`, `sla_breach`, `escalation`) | Required |
| `message` | text | Required, human-readable summary |
| `ticket_id` | UUID (FK → `tickets.id`), nullable | The related ticket, when applicable |
| `is_read` | boolean | Default `false`; togglable (FR-012) |
| `created_at` | timestamp | Server-set on insert; used for list ordering |

**Notes**: create/list/mark-read only — no delete endpoint (not required by any FR).

## Relationships

- `SlaPolicy` references `TicketPriority` (required) and optionally `TicketCategory` (Phase 2).
- `Ticket.response_due_at`/`resolution_due_at` are plain calculated columns — no new
  relationship, just derived data stored for query efficiency (avoiding a join+calculation on
  every ticket read).
- `Department.last_round_robin_user_id` references `User` (Phase 0) — purely internal rotation
  state, not exposed as a "current owner" of anything.
- `Notification` references its recipient `User` (required) and optionally the related `Ticket`.
