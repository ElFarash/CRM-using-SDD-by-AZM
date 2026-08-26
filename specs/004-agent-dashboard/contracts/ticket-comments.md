# Contract: Internal Ticket Comments API

Base path: `/api/tickets/{ticket_id}/comments`. Requires a valid bearer token. Entirely separate
from Phase 2's `GET /api/tickets/{ticket_id}/events` (customer-facing history) — comments here
are never shown to a customer (research.md).

## POST /api/tickets/{ticket_id}/comments

Add an internal comment (FR-011, FR-012).

**Request body**: `{ "text": "string (required, non-empty; may contain plain-text @name mentions)" }`

**Response 201**:
```json
{
  "id": "uuid",
  "ticket_id": "uuid",
  "text": "string",
  "author": { "id": "uuid", "full_name": "string" },
  "created_at": "timestamp"
}
```

## GET /api/tickets/{ticket_id}/comments

List internal comments, chronological order (FR-013).

**Response 200**:
```json
{ "items": [ /* comment objects, shape as above */ ] }
```
`items` is `[]` when none exist yet — the frontend shows an explicit empty state (FR-013).

## Out of scope for this phase

No update/delete endpoint for comments, and no `@name` validation against real users (FR-012 —
mentions are stored and displayed as plain text only).
