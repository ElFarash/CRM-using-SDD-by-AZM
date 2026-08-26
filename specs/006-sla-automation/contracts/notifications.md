# Contract: Notifications API

Base path: `/api/notifications`. Requires a valid bearer token. All operations are scoped
server-side to the signed-in agent as recipient — no cross-agent notification access (research.md,
Constitution VII).

## GET /api/notifications

List the signed-in agent's notifications, most recent first (FR-012, FR-013).

**Query params**: `unread_only` (boolean, default `false`)

**Response 200**:
```json
{
  "items": [
    {
      "id": "uuid",
      "type": "assignment | sla_breach | escalation",
      "message": "string",
      "ticket_id": "uuid | null",
      "is_read": "boolean",
      "created_at": "timestamp"
    }
  ],
  "unread_count": "integer"
}
```
`items` is `[]` when the agent has none — the frontend renders an explicit empty state (FR-013).

## PATCH /api/notifications/{notification_id}/read

Mark a notification read (FR-012).

**Request body**: `{ "is_read": true }`

**Response 200**: the updated notification (shape as above).

**Response 404**: doesn't exist or doesn't belong to the signed-in agent.

## Out of scope for this phase

No delete endpoint, no "mark all read" bulk endpoint (not required by any FR — the frontend may
call the single-item endpoint per notification).
