# Contract: Portal Tickets API

Base path: `/api/portal/tickets`. Requires a valid portal bearer token (see
`portal-auth.md`). Every endpoint here scopes to `current_customer.id`; a ticket that does not
belong to the signed-in customer is treated as not found (404), never leaking its existence
(FR-009, edge case: guessing another customer's ticket id).

## POST /api/portal/tickets

Submit a new ticket (FR-005).

**Request body**:
```json
{ "title": "string (required)", "description": "string (required)" }
```

**Behavior**: Creates a `Ticket` owned by `current_customer.id` via the same
`ticket_service.create_ticket` path every other channel uses (default category/priority,
department/branch, SLA due-time calculation, round-robin assignment all apply unchanged), then
records the description as the first `ChannelMessage` with `channel_type="portal"`,
`direction="inbound"`, `actor_id=null`.

**Response 201**: `PortalTicketOut` (see below).

**Response 422**: missing/empty title or description.

## GET /api/portal/tickets

List the signed-in customer's own tickets (FR-006), across every origin channel.

**Response 200**:
```json
{ "items": [ /* PortalTicketSummaryOut[] */ ] }
```
`items` is `[]` when the customer has no tickets yet — rendered as an explicit empty state, not
an error.

## GET /api/portal/tickets/{ticket_id}

Get one of the signed-in customer's own tickets, including its full thread (FR-007) and CSAT
state (FR-012, FR-014).

**Response 200**: `PortalTicketOut`.

**Response 404**: ticket does not exist, or exists but belongs to a different customer.

## POST /api/portal/tickets/{ticket_id}/reply

Add a reply to the signed-in customer's own ticket (FR-008).

**Request body**:
```json
{ "body": "string (required)" }
```

**Behavior**: Delegates to the existing `intake_service.append_to_ticket(..., channel_type=
"portal", ...)`, which appends the message and auto-reopens a `resolved`/`closed` ticket to
`in_progress` — identical behavior to every other channel's inbound message, per research.md.

**Response 201**: `PortalChannelMessageOut`.

**Response 404**: ticket does not exist or is not owned by the signed-in customer.

**Response 422**: empty body.

## POST /api/portal/tickets/{ticket_id}/rating

Submit a CSAT rating for the signed-in customer's own closed ticket (FR-012, FR-013).

**Request body**:
```json
{ "rating": "integer 1-5 (required)", "comment": "string (optional)" }
```

**Response 201**: `PortalTicketOut` (updated, with `csat_*` fields populated).

**Response 404**: ticket does not exist or is not owned by the signed-in customer.

**Response 409**: `{ "detail": "This ticket is not closed." }` when `status != "closed"`, or
`{ "detail": "This ticket has already been rated." }` when `csat_submitted_at IS NOT NULL`.

**Response 422**: `rating` outside 1–5.

## PortalTicketSummaryOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "status": "open | in_progress | resolved | closed",
  "created_at": "iso8601",
  "updated_at": "iso8601"
}
```

## PortalTicketOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "status": "open | in_progress | resolved | closed",
  "created_at": "iso8601",
  "updated_at": "iso8601",
  "thread": [ /* PortalChannelMessageOut[] */ ],
  "csat_rating": "integer | null",
  "csat_comment": "string | null",
  "csat_submitted_at": "iso8601 | null"
}
```

## PortalChannelMessageOut shape

```json
{
  "id": "uuid",
  "direction": "inbound | outbound",
  "body": "string",
  "author": "\"You\" | staff full_name | null",
  "created_at": "iso8601"
}
```
