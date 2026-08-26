# Contract: Organization (Departments & Branches) API

Base path: `/api/org`. All endpoints are read-only in this phase (FR-010, FR-011). Require a
valid bearer token.

## GET /api/org/departments

**Response 200**:
```json
{
  "items": [
    { "id": "uuid", "name": "string", "code": "string" }
  ]
}
```
`items` is `[]` when none are configured yet (Edge Case: empty state) — the frontend renders an
explicit "no departments configured yet" message for this case, never an error.

## GET /api/org/branches

**Response 200**:
```json
{
  "items": [
    { "id": "uuid", "name": "string", "code": "string" }
  ]
}
```
`items` is `[]` when none are configured yet, same empty-state handling as above.

## Out of scope for this phase

Create/update/delete endpoints for Department and Branch are intentionally not part of this
contract — they are delivered with the admin UI in a later phase (see spec.md Assumptions).
