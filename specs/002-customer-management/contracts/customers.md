# Contract: Customers API

Base path: `/api/customers`. All endpoints require a valid bearer token (reuses Phase 0 auth).

## POST /api/customers

Create a customer (FR-001, FR-002).

**Request body**:
```json
{
  "name": "string (required)",
  "email": "string | null",
  "phone": "string | null",
  "company": "string | null",
  "department_id": "uuid | null",
  "branch_id": "uuid | null"
}
```
At least one of `email`/`phone` is required — omitting both returns `422`.

**Response 201**: `CustomerOut` (see below).

**Response 409** (duplicate email — FR-002):
```json
{ "detail": "A customer with this email already exists." }
```

## GET /api/customers

List/search customers (FR-004, FR-005, FR-006).

**Query params**: `q` (optional string — matched against name/email/phone/company)

**Response 200**:
```json
{ "items": [ /* CustomerOut[] */ ] }
```
`items` is `[]` when no customers match — the frontend renders an explicit empty/no-results
state, never an error.

## GET /api/customers/{customer_id}

Get full profile for one customer (FR-007).

**Response 200**: `CustomerOut`.
**Response 404**: `{ "detail": "Customer not found." }`

## PATCH /api/customers/{customer_id}

Edit a customer's profile fields (FR-008, FR-009).

**Request body**: any subset of the `POST` body fields.

**Response 200**: `CustomerOut`.
**Response 409** (email would collide with a different customer — FR-009):
```json
{ "detail": "Another customer already uses this email." }
```

## CustomerOut shape

```json
{
  "id": "uuid",
  "name": "string",
  "email": "string | null",
  "phone": "string | null",
  "company": "string | null",
  "department_id": "uuid | null",
  "branch_id": "uuid | null",
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

## Out of scope for this phase

No `DELETE /api/customers/{id}` endpoint — customer deletion is explicitly out of scope
(spec.md Assumptions).
