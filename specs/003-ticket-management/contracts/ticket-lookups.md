# Contract: Ticket Categories & Priorities API

Base path: `/api/ticket-categories` and `/api/ticket-priorities`. Requires a valid bearer token.
(No separate admin role exists yet — see spec.md Assumptions — so any authenticated user may
call these in this phase.)

## GET /api/ticket-categories

**Response 200**: `{ "items": [ { "id": "uuid", "name": "string", "code": "string" } ] }`

## POST /api/ticket-categories

Add a category (FR-018).

**Request body**: `{ "name": "string (required)", "code": "string (required)" }`

**Response 201**: `{ "id": "uuid", "name": "string", "code": "string" }`

**Response 409**: name or code already in use.

## DELETE /api/ticket-categories/{category_id}

Remove a category (FR-019).

**Response 204**: no content.

**Response 409** (still referenced by at least one ticket):
```json
{ "detail": "Cannot remove a category used by 3 ticket(s)." }
```

## GET /api/ticket-priorities

**Response 200**:
```json
{ "items": [ { "id": "uuid", "name": "string", "code": "string", "sort_order": "integer" } ] }
```
Ordered by `sort_order` ascending.

## POST /api/ticket-priorities

Add a priority (FR-018).

**Request body**:
```json
{ "name": "string (required)", "code": "string (required)", "sort_order": "integer (required)" }
```

**Response 201**: `{ "id": "uuid", "name": "string", "code": "string", "sort_order": "integer" }`

**Response 409**: name, code, or sort_order already in use.

## DELETE /api/ticket-priorities/{priority_id}

Remove a priority (FR-019).

**Response 204**: no content.

**Response 409** (still referenced by at least one ticket):
```json
{ "detail": "Cannot remove a priority used by 1 ticket(s)." }
```
