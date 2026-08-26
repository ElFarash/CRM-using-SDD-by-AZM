# Contract: Ticket History (Events) API

Base path: `/api/tickets/{ticket_id}/events`. Requires a valid bearer token.

## GET /api/tickets/{ticket_id}/events

List a ticket's history, chronological order (FR-015).

**Response 200**:
```json
{
  "items": [
    {
      "id": "uuid",
      "ticket_id": "uuid",
      "event_type": "created | status_changed | assigned",
      "description": "string",
      "actor": { "id": "uuid", "full_name": "string" },
      "created_at": "timestamp"
    }
  ]
}
```
`items` always contains at least the `created` event for any existing ticket (FR-014) — never
an empty-state case in practice, but the frontend still renders whatever is returned rather than
assuming a fixed minimum count.

## Out of scope for this phase — by design (FR-016)

No POST/PATCH/DELETE endpoint exists for this resource. Events are written internally by
`ticket_service.py` as a side effect of `POST /api/tickets`, `PATCH .../status`, and
`PATCH .../assignment` — never through a directly callable write endpoint. This makes the log
append-only by omission, the same pattern used for Customer Interactions in Phase 1.
