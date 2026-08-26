# Contract: Customer Notes API

Base path: `/api/customers/{customer_id}/notes`. Requires a valid bearer token.

## POST /api/customers/{customer_id}/notes

Add a note (FR-010).

**Request body**:
```json
{ "text": "string (required, non-empty)" }
```

**Response 201**:
```json
{
  "id": "uuid",
  "customer_id": "uuid",
  "text": "string",
  "author": { "id": "uuid", "full_name": "string" },
  "created_at": "timestamp"
}
```

## GET /api/customers/{customer_id}/notes

List notes, most recent first (FR-011).

**Response 200**:
```json
{ "items": [ /* note objects, shape as above */ ] }
```
`items` is `[]` when no notes exist yet — frontend shows an explicit empty state (FR-011).

## Out of scope for this phase

No update/delete endpoints for notes.
