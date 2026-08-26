# Contract: Tickets API

Base path: `/api/tickets`. All endpoints require a valid bearer token (reuses Phase 0 auth).

## POST /api/tickets

Create a ticket (FR-001, FR-002, FR-003).

**Request body**:
```json
{
  "title": "string (required)",
  "description": "string | null",
  "category_id": "uuid (required)",
  "priority_id": "uuid (required)",
  "customer_id": "uuid (required)",
  "department_id": "uuid | null",
  "branch_id": "uuid | null"
}
```

**Response 201**: `TicketOut` (see below), `status: "open"`, `is_escalated: false`.

**Response 422**: missing/invalid required field (title/category_id/priority_id/customer_id).

**Response 404**: referenced customer/category/priority does not exist.

## GET /api/tickets

List/filter tickets (FR-005, FR-006).

**Query params**: `q` (free text over title/description, escaped per research.md), `status`,
`category_id`, `priority_id`, `assignee_id` (all optional, exact match except `q`).

**Response 200**:
```json
{ "items": [ /* TicketOut[] */ ] }
```
`items` is `[]` when none match — the frontend renders an explicit empty state, never an error.

## GET /api/tickets/{ticket_id}

Get full detail for one ticket (FR-007).

**Response 200**: `TicketOut`.
**Response 404**: `{ "detail": "Ticket not found." }`

## PATCH /api/tickets/{ticket_id}/assignment

Assign or reassign a ticket (FR-008, FR-009, FR-010).

**Request body**:
```json
{ "assignee_id": "uuid (required)" }
```

**Response 200**: `TicketOut` with the new `assignee` set.

**Response 409** (target user inactive — FR-009):
```json
{ "detail": "Cannot assign to an inactive user." }
```

**Response 404**: target user does not exist.

## PATCH /api/tickets/{ticket_id}/status

Change a ticket's status (FR-011, FR-012).

**Request body**:
```json
{ "status": "open | in_progress | resolved | closed" }
```

**Response 200**: `TicketOut` with the new `status`.

**Response 409** (not an allowed transition — FR-012):
```json
{ "detail": "Cannot move a ticket from 'open' directly to 'closed'." }
```

## PATCH /api/tickets/{ticket_id}/escalation

Toggle the escalation flag, independent of status (FR-013).

**Request body**:
```json
{ "is_escalated": true }
```

**Response 200**: `TicketOut` with the new `is_escalated` value.

## TicketOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "status": "open | in_progress | resolved | closed",
  "is_escalated": "boolean",
  "category": { "id": "uuid", "name": "string" },
  "priority": { "id": "uuid", "name": "string", "sort_order": "integer" },
  "customer": { "id": "uuid", "name": "string" },
  "assignee": { "id": "uuid", "full_name": "string" } | null,
  "department_id": "uuid | null",
  "branch_id": "uuid | null",
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

## Out of scope for this phase

No `DELETE /api/tickets/{id}` endpoint — ticket deletion is explicitly out of scope (spec.md
Assumptions). No general `PATCH /api/tickets/{id}` for arbitrary field edits — title/description/
category/priority edits are not part of this phase's contract beyond creation.
