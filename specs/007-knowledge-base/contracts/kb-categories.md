# Contract: Knowledge Base Categories API

Base path: `/api/kb/categories`. Requires a valid bearer token.

## GET /api/kb/categories

**Response 200**: `{ "items": [ { "id": "uuid", "name": "string", "code": "string" } ] }`

## POST /api/kb/categories

**Request body**: `{ "name": "string (required)", "code": "string (required)" }`

**Response 201**: `{ "id": "uuid", "name": "string", "code": "string" }`

**Response 409**: name or code already in use.

## Out of scope for this phase

No update/delete endpoints (mirrors `TicketCategory`'s Phase 2 scope; no FR requires it).
