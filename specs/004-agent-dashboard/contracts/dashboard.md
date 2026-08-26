# Contract: Dashboard API

Base path: `/api/dashboard`. Requires a valid bearer token; always scoped to the signed-in agent.

## GET /api/dashboard

Returns the signed-in agent's assigned tickets and count breakdowns (FR-001, FR-002).

**Response 200**:
```json
{
  "tickets": [ /* TicketOut[] — shape from specs/003-ticket-management/contracts/tickets.md */ ],
  "counts_by_status": { "open": 0, "in_progress": 0, "resolved": 0, "closed": 0 },
  "counts_by_priority": { "<priority-id>": { "name": "string", "count": 0 } }
}
```
`tickets` is `[]` when the agent has none — the frontend renders an explicit "no tickets
assigned" state (FR-003), never an error. `counts_by_status` always includes all four status
keys (zero-filled) so the frontend never needs to guess a missing key exists.
