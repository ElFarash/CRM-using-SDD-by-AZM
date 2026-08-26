# Contract: Customer Interactions API

Base path: `/api/customers/{customer_id}/interactions`. Requires a valid bearer token.

## POST /api/customers/{customer_id}/interactions

Manually record an interaction history entry (FR-016).

**Request body**:
```json
{ "description": "string (required, non-empty)" }
```

**Response 201**:
```json
{
  "id": "uuid",
  "customer_id": "uuid",
  "description": "string",
  "author": { "id": "uuid", "full_name": "string" },
  "created_at": "timestamp"
}
```

## GET /api/customers/{customer_id}/interactions

List interaction history entries, chronological order (FR-017).

**Response 200**:
```json
{ "items": [ /* interaction objects, shape as above */ ] }
```
`items` is `[]` when none exist yet — frontend shows an explicit empty state (FR-017).

## Out of scope for this phase — by design (FR-018)

No update or delete endpoint exists for this resource, at all. This is not merely a permissions
restriction — the mutation path is intentionally never built, making the log append-only.
