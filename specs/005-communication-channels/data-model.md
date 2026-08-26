# Phase 4 Data Model: Communication Channels

Derived from spec.md Key Entities, refined with research.md decisions. One new table, created
via a new Alembic migration (Constitution VI), additive to the Phase 0–3 schema.

## ChannelMessage

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `ticket_id` | UUID (FK → `tickets.id`), not null | Required — every channel message belongs to a ticket |
| `channel_type` | enum(`email`, `whatsapp`, `sms`, `live_chat`, `web_form`) | Required |
| `direction` | enum(`inbound`, `outbound`) | Required |
| `body` | text | Required (may be empty string for attachment-only inbound email, per Edge Cases — never null) |
| `sender_identifier` | string, nullable | The external party's address/handle (email address or phone number); used by `intake_service` for customer matching |
| `external_message_id` | string, nullable | Provider-supplied id (email `Message-ID`, or each stub's payload id); used for dedup (research.md) |
| `delivery_status` | enum(`received`, `sent`, `failed`, `logged`) | Required (research.md) |
| `actor_id` | UUID (FK → `users.id`), nullable | The agent who sent an outbound reply; null for inbound messages and for automated/system actions |
| `created_at` | timestamp | Server-set on insert; used for thread ordering (FR-010) |

**Validation rules**: `(channel_type, external_message_id)` MUST be unique when
`external_message_id` is not null — this is the dedup mechanism (research.md, FR-007). Outbound
rows always have `direction = outbound` and a non-null `actor_id`, except automated/system
sends, which use the seeded system user (see below). Inbound rows always have `direction =
inbound` and a null `actor_id`.

**Notes**: create/list only — no update/delete endpoint (a `ChannelMessage` is an immutable
record of something that was actually sent or received, mirroring the immutability-by-omission
pattern already used for `TicketEvent`/`CustomerInteraction`/`TicketComment`).

## System User (seed data, not a new table)

A single service-account `User` row (e.g., `system@internal.local`, inactive-for-login but valid
as an `actor_id`/event actor) is seeded once, the same way Phase 0 seeds the initial admin. It is
used as the acting user for fully-automated actions that have no human agent — creating a ticket
from an inbound email/webhook/web-form submission, and reopening a ticket on an inbound reply —
so `ticket_service`'s existing signatures (which require an actor) don't need to change to accept
a nullable actor (research.md).

## Relationships

- `ChannelMessage` belongs to exactly one `Ticket` (many-to-one); it does not directly reference
  `Customer` — the customer relationship is already available via `Ticket.customer_id` (Phase 2).
- `ChannelMessage.actor_id` optionally references `User` (Phase 0) — either a real agent (manual
  outbound reply) or the seeded system user (automated creation/reopen).
- Ticket creation/reopening triggered by a `ChannelMessage` reuses Phase 2's existing `Ticket` and
  `TicketEvent` tables unchanged — no new columns on either.
