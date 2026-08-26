# Contract: Unified Ticket Thread & Reply API

Base path: `/api/tickets/{ticket_id}`. Requires a valid bearer token (agent-facing).

## GET /api/tickets/{ticket_id}/thread

List every channel message for a ticket, chronological order (FR-010, FR-011).

**Response 200**:
```json
{
  "items": [
    {
      "id": "uuid",
      "ticket_id": "uuid",
      "channel_type": "email | whatsapp | sms | live_chat | web_form",
      "direction": "inbound | outbound",
      "body": "string",
      "delivery_status": "received | sent | failed | logged",
      "actor": { "id": "uuid", "full_name": "string" } | null,
      "created_at": "timestamp"
    }
  ]
}
```
`items` is `[]` when the ticket has no channel messages yet — the frontend renders an explicit
empty state (FR-011), never an error.

## POST /api/tickets/{ticket_id}/reply

Send a reply on whatever channel the ticket's most recent inbound message came in on (FR-008,
FR-017).

**Request body**: `{ "body": "string (required, non-empty)" }`

**Response 201**: a `ChannelMessage` (shape as above), `direction: "outbound"`.
- For an email-linked ticket: attempts real SMTP delivery; `delivery_status` is `sent` or
  `failed` depending on the outcome (FR-008, FR-009).
- For a stubbed-channel-linked ticket: `delivery_status` is always `logged`, no external call is
  made (FR-017, FR-018).

**Response 409**: the ticket has no prior channel message to reply on (no channel context to
reply through) — reply is only meaningful once a channel conversation exists.
