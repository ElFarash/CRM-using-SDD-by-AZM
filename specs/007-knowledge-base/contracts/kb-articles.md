# Contract: Knowledge Base Articles API

Base path: `/api/kb/articles`. Requires a valid bearer token.

## POST /api/kb/articles

Create an article (FR-001, FR-002).

**Request body**:
```json
{
  "title": "string (required)",
  "body": "string (required)",
  "category_id": "uuid (required)",
  "tags": ["string"]
}
```

**Response 201**: `ArticleOut` (see below).

**Response 422**: missing title/body.

**Response 404**: referenced category does not exist.

## GET /api/kb/articles

List/search articles (FR-003, FR-007, FR-008, FR-009, FR-010).

**Query params**: `q` (optional free text, matched via full-text search, ranked per
research.md), `category_id` (optional exact filter, combinable with `q`).

**Response 200**:
```json
{ "items": [ /* ArticleOut[] */ ] }
```
`items` is `[]` when nothing matches — the frontend renders an explicit empty state (FR-004/
FR-009 depending on context: no articles at all vs. no search matches), never an error.

## GET /api/kb/articles/{article_id}

Get full article content (FR-005).

**Response 200**: `ArticleOut`.
**Response 404**: `{ "detail": "Article not found." }`

## PATCH /api/kb/articles/{article_id}

Edit an article (FR-006).

**Request body**: any subset of `{ "title", "body", "category_id", "tags" }`.

**Response 200**: `ArticleOut`.

## ArticleOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "body": "string",
  "category": { "id": "uuid", "name": "string" },
  "tags": ["string"],
  "author": { "id": "uuid", "full_name": "string" },
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

## Out of scope for this phase

No `DELETE /api/kb/articles/{id}` endpoint (spec.md Assumptions).
