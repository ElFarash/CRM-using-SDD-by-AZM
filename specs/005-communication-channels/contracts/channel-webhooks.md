# Contract: Stubbed Channel Webhooks

Base path: `/api/channels/{channel}/webhook` where `{channel}` is `whatsapp`, `sms`, or
`live-chat`. **Unauthenticated** — these represent inbound calls from external providers, which
cannot present a CRM bearer token (mirrors how real provider webhooks work; a shared-secret
header could be added later without changing this contract's shape).

## POST /api/channels/{channel}/webhook

Accepts an inbound message payload from the (stubbed) provider (FR-015, FR-016).

**Request body** (generic shape used identically across all three stub channels for this
phase — see research.md's shared adapter interface):
```json
{
  "external_message_id": "string (required) — the provider's id for this message",
  "conversation_id": "string (required) — provider's thread/conversation identifier",
  "sender": "string (required) — phone number or handle",
  "body": "string (required)"
}
```

**Response 201**: `{ "ticket_id": "uuid", "channel_message_id": "uuid" }` — the created/updated
ticket and the stored message.

**Response 422**: payload missing a required field — rejected cleanly, no ticket/message created
(FR-016).

**Behavior**: mirrors email inbound (research.md, FR-001–FR-003, FR-007): `conversation_id` is
matched against prior `ChannelMessage.external_message_id`/thread linkage for that channel to
decide create-vs-append; `external_message_id` is used for the dedup check.

## Out of scope for this phase

No outbound-triggering endpoint here — outbound replies for these channels go through
`POST /api/tickets/{ticket_id}/reply` (ticket-thread.md) like every other channel; this contract
covers inbound intake only.
