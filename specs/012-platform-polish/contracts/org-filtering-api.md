# Contract: Org Assignment Summaries & Cross-Screen Department/Branch Filtering

## `GET /api/org/departments` / `GET /api/org/branches` (existing endpoints, response extended)

- **Permission**: `config:view` (unchanged from Phase 9).
- **Response 200**: each item gains two fields per data-model.md —
  `{ ..., assigned_user_count: int, open_ticket_count: int }`

## `PATCH /api/org/departments/{id}` / `PATCH /api/org/branches/{id}` (existing endpoints, response extended)

- **Permission**: `config:manage` (unchanged from Phase 9).
- **Request**: unchanged (`{ name?, code?, is_active? }`).
- **Response 200**: when `is_active` is being set to `false` and the department/branch has
  active assignments, the response includes a non-null `warning` field per data-model.md:
  `{ ..., warning: { assigned_user_count: int, open_ticket_count: int } | null }`. The
  deactivation still succeeds (FR-011 — assignments are preserved, not blocked); the frontend
  is responsible for confirming with the admin before calling this endpoint when a prior
  fetch already showed non-zero counts (i.e., the warning is informational/confirmatory, not
  a hard error requiring a second call).

## `GET /api/tickets` (existing endpoint, new query params)

- **New params**: `department_id: uuid.UUID | None`, `branch_id: uuid.UUID | None` —
  combinable with existing `q`/`status`/`category_id`/`priority_id`/`assignee_id`/
  `customer_id` params (AND semantics with all existing filters).

## `GET /api/customers` (existing endpoint, new query params)

- **New params**: `department_id: uuid.UUID | None`, `branch_id: uuid.UUID | None` —
  combinable with the existing `q` param.

## `GET /api/reports/{ticket-volume,sla-performance,agent-performance,csat}` (existing endpoints, new query params)

- **New params**: `department_id: uuid.UUID | None`, `branch_id: uuid.UUID | None` on all
  four report endpoints — combinable with each endpoint's existing `from`/`to` date-range
  params, scoping the underlying aggregate query to matching tickets.
