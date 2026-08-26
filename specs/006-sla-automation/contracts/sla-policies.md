# Contract: SLA Policies API

Base path: `/api/sla-policies`. Requires a valid bearer token.

## GET /api/sla-policies

List configured SLA policies (FR-005).

**Response 200**:
```json
{
  "items": [
    {
      "id": "uuid",
      "priority": { "id": "uuid", "name": "string" },
      "category": { "id": "uuid", "name": "string" } | null,
      "response_minutes": "integer",
      "resolution_minutes": "integer"
    }
  ]
}
```

## POST /api/sla-policies

Add a policy (FR-001).

**Request body**:
```json
{
  "priority_id": "uuid (required)",
  "category_id": "uuid | null",
  "response_minutes": "integer (required, > 0)",
  "resolution_minutes": "integer (required, >= response_minutes)"
}
```

**Response 201**: same shape as a list item.

**Response 409**: a policy already exists for this `(priority_id, category_id)` combination.

## Out of scope for this phase

No update/delete endpoints (spec.md Assumptions: "simple table, no visual rule builder yet").
