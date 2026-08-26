# Contract: Tasks API

Base path: `/api/tasks`. Requires a valid bearer token. All operations are scoped to the
signed-in agent as owner (research.md) — there is no way to view or modify another agent's
tasks through this API.

## POST /api/tasks

Create a task (FR-007, FR-008).

**Request body**:
```json
{
  "title": "string (required)",
  "due_date": "date (required, YYYY-MM-DD)",
  "ticket_id": "uuid | null",
  "customer_id": "uuid | null"
}
```

**Response 201**: `TaskOut` (see below), `is_complete: false`.

## GET /api/tasks

List the signed-in agent's tasks (FR-009).

**Response 200**:
```json
{ "items": [ /* TaskOut[] */ ] }
```
`items` is `[]` when the agent has none — the frontend renders an explicit "no tasks yet" state
(FR-010), never an error.

## PATCH /api/tasks/{task_id}/completion

Toggle completion (FR-009).

**Request body**: `{ "is_complete": true }`

**Response 200**: `TaskOut` with the new `is_complete` value.

**Response 404**: task doesn't exist or doesn't belong to the signed-in agent (indistinguishable
from the caller's perspective, by design — no information leak about other agents' tasks).

## TaskOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "due_date": "date",
  "is_complete": "boolean",
  "ticket": { "id": "uuid", "title": "string" } | null,
  "customer": { "id": "uuid", "name": "string" } | null,
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

## Out of scope for this phase

No general edit endpoint beyond the completion toggle, no delete endpoint (spec.md scope: FR-007
through FR-010 only).
