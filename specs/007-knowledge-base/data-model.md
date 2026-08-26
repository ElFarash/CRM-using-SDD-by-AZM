# Phase 6 Data Model: Knowledge Base

Derived from spec.md Key Entities, refined with research.md decisions. Three new tables via one
new Alembic migration (Constitution VI), additive to the Phase 0–5 schema.

## ArticleCategory

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string, unique | Required |
| `code` | string, unique | Required short identifier |
| `created_at` | timestamp | Server-set on insert |

**Notes**: create/list only in this phase (mirrors `TicketCategory`'s scope — no delete
endpoint required by any FR).

## Article

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `title` | string | Required (FR-001, FR-002) |
| `body` | text | Required (FR-001, FR-002); plain/Markdown text, no HTML pipeline (research.md) |
| `category_id` | UUID (FK → `article_categories.id`), not null | Required (FR-001) |
| `tags` | text[] | Free-text labels (research.md); may be empty |
| `search_vector` | tsvector, generated | `setweight(title, 'A') || setweight(body, 'B')`, GIN-indexed (research.md) — not set directly by the application |
| `author_id` | UUID (FK → `users.id`), not null | The agent who created the article |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Validation rules**: `title` and `body` must be non-empty (FR-002). `category_id` must
reference an existing `ArticleCategory`.

**Notes**: create/list/view/edit only — no delete endpoint (spec.md Assumptions).

## TicketSuggestedResource

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `ticket_id` | UUID (FK → `tickets.id`), not null | Required |
| `article_id` | UUID (FK → `articles.id`), not null | Required |
| `linked_by_id` | UUID (FK → `users.id`), not null | The agent who created the link |
| `linked_at` | timestamp | Server-set on insert |

**Validation rules**: `(ticket_id, article_id)` MUST be unique — the dedup guard for FR-012
(research.md).

**Notes**: create/list/delete (unlink) only — matches FR-011/FR-013/FR-014.

## Relationships

- `Article` references `ArticleCategory` (required) and its authoring `User` (Phase 0).
- `TicketSuggestedResource` references `Ticket` (Phase 2) and `Article` (many-to-many via this
  join table) and the linking `User`.
- No existing table gains a new column this phase — all three new tables are purely additive.
