# Contract: Quick Replies API

Base path: `/api/quick-replies`. Requires a valid bearer token. All operations are scoped to the
signed-in agent as owner (research.md) — quick replies are personal in this phase.

## POST /api/quick-replies

Create a quick reply (FR-014).

**Request body**: `{ "title": "string (required)", "body": "string (required, non-empty)" }`

**Response 201**: `{ "id": "uuid", "title": "string", "body": "string", "created_at": "timestamp" }`

## GET /api/quick-replies

List the signed-in agent's quick replies (FR-014, FR-016).

**Response 200**:
```json
{ "items": [ { "id": "uuid", "title": "string", "body": "string", "created_at": "timestamp" } ] }
```
`items` is `[]` when none exist yet — the frontend shows an explicit "no quick replies yet"
state (FR-016).

## DELETE /api/quick-replies/{quick_reply_id}

Remove a quick reply (FR-014).

**Response 204**: no content.

**Response 404**: doesn't exist or doesn't belong to the signed-in agent.

## Out of scope for this phase

No edit endpoint (spec.md scope: create/view/remove only, FR-014). Insertion into a ticket
reply box (FR-015) is a pure frontend action against already-fetched quick replies — it has no
corresponding backend endpoint (research.md).
