# Contract Addendum: Ticket List `customer_id` Filter

Extends `GET /api/tickets` from `specs/003-ticket-management/contracts/tickets.md` (no new
endpoint, no breaking change — purely additive).

## GET /api/tickets?customer_id={customer_id}

**New query param**: `customer_id` (optional, exact match) — returns only tickets linked to
that customer, used by the customer info panel (FR-006) to list "other tickets" for a customer.

All existing filters (`q`, `status`, `category_id`, `priority_id`, `assignee_id`) remain
unchanged and may be combined with `customer_id`.

**Response 200**: unchanged shape — `{ "items": [ /* TicketOut[] */ ] }`.
