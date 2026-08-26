# Contract Addendum: Ticket SLA Fields

Extends `TicketOut` from `specs/003-ticket-management/contracts/tickets.md` (purely additive,
no breaking change).

## TicketOut gains two fields

```json
{
  "...": "existing TicketOut fields unchanged",
  "response_due_at": "timestamp | null",
  "resolution_due_at": "timestamp | null"
}
```

Populated automatically on `POST /api/tickets` (FR-002).

## Gap found during planning: no endpoint changes a ticket's priority post-creation

Phase 2's ticket contract only exposes `PATCH /status`, `PATCH /assignment`, `PATCH /escalation`
— there is no way to change a ticket's priority after creation, which FR-003 requires triggering
a due-time recalculation from. This phase adds the missing endpoint:

## PATCH /api/tickets/{id}/priority

**Request body**: `{ "priority_id": "uuid (required)" }`

**Response 200**: `TicketOut` with the new `priority` and recalculated `response_due_at`/
`resolution_due_at` (FR-003).

**Response 404**: the referenced priority does not exist.
