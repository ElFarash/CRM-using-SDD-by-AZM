# Phase 3 Data Model: Agent Dashboard

Derived from spec.md Key Entities, refined with research.md decisions. All tables are created
via a new Alembic migration (Constitution VI), additive to the Phase 0–2 schema. No existing
table gains a new column — the only schema-adjacent change is a new query filter on the
already-existing `GET /api/tickets` endpoint (research.md).

## Task

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `title` | string | Required (FR-007) |
| `due_date` | date | Required (FR-007); past dates are accepted (Edge Cases) |
| `is_complete` | boolean | Default `false`; togglable (FR-009) |
| `owner_id` | UUID (FK → `users.id`), not null | The creating agent; all list access is scoped to this (research.md) |
| `ticket_id` | UUID (FK → `tickets.id`), nullable | Optional association (FR-008) |
| `customer_id` | UUID (FK → `customers.id`), nullable | Optional association (FR-008) |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Notes**: create/list/toggle-complete only in this phase — no general edit or delete endpoint
(not required by any FR).

## TicketComment

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `ticket_id` | UUID (FK → `tickets.id`), not null | Required |
| `text` | text | Required, non-empty; may contain plain-text "@name" mentions (FR-012) |
| `author_id` | UUID (FK → `users.id`), not null | The agent who wrote the comment |
| `created_at` | timestamp | Server-set on insert; used for chronological ordering |

**Notes**: create/list only — no update/delete endpoint exists at all, mirroring the
immutability-by-omission pattern used for `CustomerInteraction` (Phase 1) and `TicketEvent`
(Phase 2). Entirely separate from Phase 2's `TicketEvent` table (research.md) — never surfaced
to a customer-facing view.

## QuickReply

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `title` | string | Required (FR-014) |
| `body` | text | Required, non-empty (FR-014) |
| `owner_id` | UUID (FK → `users.id`), not null | The creating agent; all list access is scoped to this (research.md) |
| `created_at` | timestamp | Server-set on insert |

**Notes**: create/list/delete only — no edit endpoint (not required by any FR; an agent can
delete and recreate if wording needs to change, which is acceptable at this POC scale).

## Relationships

- `Task` optionally references `Ticket` (Phase 2) and/or `Customer` (Phase 1), and always
  references its owning `User` (Phase 0).
- `TicketComment` belongs to exactly one `Ticket` (many-to-one) and references the authoring
  `User`.
- `QuickReply` belongs to exactly one owning `User` (many-to-one); no other relationships.

## Non-schema change: Ticket list filter

`GET /api/tickets` (Phase 2) gains an optional `customer_id` query filter, exact match against
the already-existing `Ticket.customer_id` column — no migration needed, this is a service/router
change only (see contracts/tickets-filter.md).
