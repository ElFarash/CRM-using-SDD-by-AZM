# Phase 2 Data Model: Ticket Management

Derived from spec.md Key Entities, refined with research.md decisions. All tables are created
via a new Alembic migration (Constitution VI), additive to the Phase 0/1 schema.

## TicketCategory

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string, unique | Required (FR-018) |
| `code` | string, unique | Required short identifier |
| `created_at` | timestamp | Server-set on insert |

**Notes**: Seeded with defaults (General, Billing, Technical) at migration/seed time (FR-017).
Deletion blocked while referenced by any `Ticket` (FR-019, research.md).

## TicketPriority

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string, unique | Required (FR-018) |
| `code` | string, unique | Required short identifier |
| `sort_order` | integer, unique | Required; supports relative ordering (research.md) |
| `created_at` | timestamp | Server-set on insert |

**Notes**: Seeded with defaults (Low=1, Medium=2, High=3, Urgent=4). Deletion blocked while
referenced by any `Ticket` (FR-019).

## Ticket

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `title` | string | Required (FR-001, FR-002) |
| `description` | text, nullable | Optional free text |
| `category_id` | UUID (FK → `ticket_categories.id`), not null | Required (FR-001, FR-002) |
| `priority_id` | UUID (FK → `ticket_priorities.id`), not null | Required (FR-001, FR-002) |
| `status` | enum(`open`, `in_progress`, `resolved`, `closed`) | Default `open` on create (FR-003); transitions validated per research.md |
| `is_escalated` | boolean | Default `false`; togglable independent of status (FR-013) |
| `customer_id` | UUID (FK → `customers.id`), not null | Required (FR-001, FR-002) |
| `assignee_id` | UUID (FK → `users.id`), nullable | Set via assignment (FR-008); must reference an active user (FR-009) |
| `department_id` | UUID (FK → `departments.id`), nullable | Optional scope (Constitution IV, FR-004) |
| `branch_id` | UUID (FK → `branches.id`), nullable | Optional scope (Constitution IV, FR-004) |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Validation rules**: `title`, `category_id`, `priority_id`, `customer_id` required at creation;
`status` only changes via the allowed-transition table (research.md); `assignee_id` may only be
set to a user with `is_active = true`.

## TicketEvent

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `ticket_id` | UUID (FK → `tickets.id`), not null | Required |
| `event_type` | enum(`created`, `status_changed`, `assigned`) | Required |
| `description` | text | Required, human-readable summary of the change (research.md) |
| `actor_id` | UUID (FK → `users.id`), not null | The agent who made the change |
| `created_at` | timestamp | Server-set on insert; used for chronological ordering (FR-015) |

**Notes**: append-only — create/read only, no update/delete endpoint exists at all (FR-016),
mirroring the `CustomerInteraction` pattern from Phase 1.

## Relationships

- `Ticket` references `TicketCategory`, `TicketPriority` (required), `Customer` (required, Phase
  1), `User` as assignee (optional, Phase 0), and optionally `Department`/`Branch` (Phase 0).
- `TicketEvent` belongs to exactly one `Ticket` (many-to-one) and references the acting `User`.
- `TicketCategory`/`TicketPriority` are referenced by many `Ticket` rows; deletion is blocked
  while any reference exists (research.md).
