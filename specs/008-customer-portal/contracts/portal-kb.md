# Contract: Portal Knowledge Base API

Base path: `/api/portal/kb/articles`. Requires a valid portal bearer token (see
`portal-auth.md`). Read-only — the portal never creates, edits, or deletes articles (that
remains staff-only, per Phase 6).

## GET /api/portal/kb/articles

Browse or search knowledge base articles (FR-010).

**Query params**: `q` (optional free text; when present, delegates to the same
`article_service.search_articles` ranked full-text search Phase 6 built for staff — same
title-weighted ranking, no separate portal search implementation). Omitted → plain list, same
as staff `GET /api/kb/articles` with no `q`.

**Response 200**:
```json
{ "items": [ /* PortalArticleSummaryOut[] */ ] }
```
`items` is `[]` when nothing matches — rendered as an explicit empty state.

## GET /api/portal/kb/articles/{article_id}

Read one article's full content (FR-011).

**Response 200**: `PortalArticleOut`.

**Response 404**: `{ "detail": "Article not found." }`

## PortalArticleSummaryOut shape

```json
{ "id": "uuid", "title": "string", "category": { "id": "uuid", "name": "string" } }
```

## PortalArticleOut shape

```json
{
  "id": "uuid",
  "title": "string",
  "body": "string",
  "category": { "id": "uuid", "name": "string" },
  "tags": ["string"]
}
```

Note: this is deliberately a narrower projection than staff's `ArticleOut` (Phase 6) — no
`author`, no internal timestamps — since the portal has no reason to expose which staff member
authored an article or when it was last edited.
