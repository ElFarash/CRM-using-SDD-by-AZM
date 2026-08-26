# Contract: Ticket Suggested Resources API

Base path: `/api/tickets/{ticket_id}/resources`. Requires a valid bearer token. Placed under the
tickets router per research.md, consistent with `/comments`, `/thread`, `/events`.

## POST /api/tickets/{ticket_id}/resources

Link an article to a ticket (FR-011).

**Request body**: `{ "article_id": "uuid (required)" }`

**Response 201**:
```json
{
  "id": "uuid",
  "ticket_id": "uuid",
  "article": { "id": "uuid", "title": "string" },
  "linked_by": { "id": "uuid", "full_name": "string" },
  "linked_at": "timestamp"
}
```

**Response 409** (already linked — FR-012): `{ "detail": "This article is already linked to this ticket." }`

**Response 404**: the ticket or the article does not exist (FR-016).

## GET /api/tickets/{ticket_id}/resources

List a ticket's linked articles (FR-013, FR-015).

**Response 200**:
```json
{ "items": [ /* link objects, shape as above */ ] }
```
`items` is `[]` when none exist — the frontend shows an explicit empty state (FR-015).

## DELETE /api/tickets/{ticket_id}/resources/{resource_id}

Unlink an article from a ticket (FR-014).

**Response 204**: no content.

**Response 404**: the link does not exist.
