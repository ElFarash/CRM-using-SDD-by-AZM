# Contract: Users (Assignable Agents) API

Base path: `/api/users`. Requires a valid bearer token. Added to support User Story 2's
"select a user from the list of available agents" (spec.md Acceptance Scenario 1) — no other
phase has yet exposed a way to list users, and Ticket assignment needs one.

## GET /api/users

List active users, for populating the assignment dropdown (FR-008).

**Query params**: `active_only` (boolean, default `true`) — the frontend never needs inactive
users for assignment (FR-009 rejects them anyway), but the flag exists for consistency.

**Response 200**:
```json
{ "items": [ { "id": "uuid", "full_name": "string", "email": "string" } ] }
```

## Out of scope for this phase

No create/update/delete endpoints for users — full user administration is out of scope until
the Security & Administration phase, consistent with earlier phases' Assumptions.
