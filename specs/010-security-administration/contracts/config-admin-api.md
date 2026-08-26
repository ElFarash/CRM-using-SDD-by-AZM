# Contract: System Configuration Admin API

Covers the six configuration entity types from spec.md User Story 3. All six already have
CRUD endpoints from earlier phases (`TicketCategory`/`TicketPriority` via the
`lookups_router` in `backend/src/routers/tickets.py`, `SlaPolicy` via `/api/sla-policies`,
`QuickReply` via `/api/quick-replies`, `Department`/`Branch` via `/api/org`) — this phase
extends each in place with permission gating and `is_active` support; no new resource paths
are introduced.

For all six entity types, the same shape applies:

## `GET /api/{resource}`

- **Permission**: `config:view` (read-only) — also satisfied by `config:manage`.
- **Query param**: `include_inactive: bool = false` — selection dropdowns elsewhere in the
  app call this without the flag (active-only, per FR-010); the admin management screen
  calls it with `include_inactive=true` to show deactivated items too.
- **Response 200**: `{ "items": [<Resource>Out, ...] }` — each `Out` schema gains `is_active`.

## `POST /api/{resource}`

- **Permission**: `config:manage`
- **Response 201**: `<Resource>Out` (created with `is_active: true`)

## `PATCH /api/{resource}/{id}`

- **Permission**: `config:manage`
- **Request**: existing fields (all optional) plus `is_active?: bool`
- **Response 200**: `<Resource>Out`
- **Note**: setting `is_active: false` is the only supported "delete" — no hard-delete
  endpoint is added, consistent with FR-010 and data-model.md's state-transition rules.

Resources covered by this contract: `ticket-categories`, `ticket-priorities`,
`sla-policies`, `quick-replies`, `departments`, `branches` (exact existing path segments
under `/api/org` preserved for `departments`/`branches`, i.e. `/api/org/departments`,
`/api/org/branches`).

**Existing hard-delete endpoints**: `ticket-categories` and `ticket-priorities` already
expose `DELETE /api/ticket-categories/{id}` / `DELETE /api/ticket-priorities/{id}` from
Phase 2. These are left in place but gated behind `config:manage`; the admin UI switches to
using the new `PATCH .../{id} {"is_active": false}` for day-to-day deactivation (so existing
FK references aren't put at risk), leaving hard delete as a lower-level operation still
available via the API for genuinely unused items.
