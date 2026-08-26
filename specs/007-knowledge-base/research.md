# Phase 6 Research: Knowledge Base

## Full-Text Search Mechanism

- **Decision**: `articles` gets a generated `search_vector tsvector` column
  (`setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', body),
  'B')`, computed via a `GENERATED ALWAYS AS (...) STORED` column or a trigger, plus a GIN index
  on it. Search queries use `websearch_to_tsquery('english', :q)` against that column, ordered by
  `ts_rank(search_vector, query) DESC`.
- **Rationale**: This is exactly what PLAN.md specifies ("Basic search via PostgreSQL full-text
  search (tsvector) — no external search engine yet") and satisfies FR-007/FR-008 directly:
  `setweight('A'/'B')` gives title matches higher rank than body matches, satisfying "keyword in
  the title ranks ahead" without any custom scoring code (Constitution II — the database does the
  ranking work). `websearch_to_tsquery` (not plain `to_tsquery`) is used because it tolerates
  natural free-text input (multiple words, no special syntax required from the agent) — the
  right choice for an admin search box, not a power-user query language.
- **Alternatives considered**: An external search engine (Elasticsearch/Meilisearch/etc.) —
  explicitly rejected by the plan itself; a plain `ILIKE '%term%'` scan (already used elsewhere
  in this codebase for simple filters) — rejected here specifically because FR-008 requires
  relevance ranking (title-match-first), which `ILIKE` alone cannot express, while `tsvector`/
  `ts_rank` gives that ranking as a database primitive.

## Empty/Stop-Word Search Handling

- **Decision**: When `websearch_to_tsquery` produces an empty query (e.g., the input was blank
  or entirely stop words), `article_service.search` returns an empty result list rather than
  falling back to "list everything" — checked via Postgres's `numnode(query) = 0` or, more
  simply, treating a blank/whitespace-only `q` parameter the same as "no search," matching the
  Edge Cases entry.
- **Rationale**: Directly satisfies the Edge Cases requirement — a stop-word-only search must
  behave like "no matching articles," not silently become "show all articles," which would be
  surprising and technically wrong (the agent asked for something specific and got everything).
- **Alternatives considered**: Falling back to the full unfiltered list on an empty tsquery —
  rejected, contradicts the explicit edge case in spec.md.

## Article Body & Tags Storage

- **Decision**: `body` is a plain `Text` column (Markdown-style plain text, no HTML/rich
  formatting pipeline); `tags` is a PostgreSQL `text[]` array column on `Article` directly — no
  separate `Tag`/`ArticleTag` join table.
- **Rationale**: Spec.md Assumptions explicitly says body has no mandated formatting toolset and
  tags need no tag-management screen — a plain text column and a native array column are the
  simplest structures satisfying both (Constitution II). A `text[]` column is still filterable/
  searchable later (e.g., `tags @> ARRAY['billing']`) without needing a join table today.
- **Alternatives considered**: A rich-text/HTML body with a WYSIWYG editor — explicitly out of
  scope per spec.md; a normalized `Tag` entity + many-to-many join table — rejected as
  unnecessary relational overhead when tags are simple free-text labels with no reuse/dedup
  requirement this phase.

## Article Category — Separate from Ticket Category

- **Decision**: A new `ArticleCategory` model/table, structurally identical in shape to
  `TicketCategory` (Phase 2) but a distinct table — no shared/reused category system.
- **Rationale**: Already decided in spec.md Assumptions (KB topics diverge from ticket-routing
  categories over time); this research confirms no technical reason exists to couple them either
  (they'd need independent CRUD lifecycles regardless, since deleting a ticket category shouldn't
  ever affect KB content and vice versa).
- **Alternatives considered**: Reusing `TicketCategory` for both — rejected per spec.md's own
  reasoning, restated here for implementation-time confirmation.

## Ticket ↔ Article Linking & Dedup

- **Decision**: `TicketSuggestedResource` is a plain join table (`ticket_id`, `article_id`,
  `linked_by_id`, `linked_at`) with a `UNIQUE(ticket_id, article_id)` constraint — the database
  itself is the dedup guard (FR-012), with the service layer translating the resulting
  `IntegrityError` into a clean 409 (matching the pattern already used for duplicate customer
  emails and SLA policies in earlier phases).
- **Rationale**: A unique constraint is the simplest, most reliable way to prevent duplicate
  links even under concurrent requests — no separate "check then insert" race to reason about,
  consistent with how duplicate-prevention was already solved in Phase 1/5.
- **Alternatives considered**: Application-level check-then-insert only — rejected for the same
  race-condition reason established in earlier phases' research.

## Endpoint Placement for Ticket-Resource Links

- **Decision**: `POST/GET/DELETE` for suggested resources live under
  `/api/tickets/{ticket_id}/resources`, implemented in `backend/src/routers/tickets.py`
  (extending the existing tickets router, the same way Phase 3's internal comments and Phase 4's
  channel thread were added) rather than under `/api/kb/...`.
- **Rationale**: The resource conceptually belongs to "things you can do with a ticket," matching
  every other ticket sub-resource added in prior phases (`/comments`, `/thread`, `/events`) — a
  consistent URL shape agents and future developers already expect from this codebase.
- **Alternatives considered**: `POST /api/kb/articles/{id}/tickets` (owned by the article side
  instead) — rejected for consistency with the established ticket-sub-resource URL pattern.

## Frontend: Article Detail/Edit Pattern

- **Decision**: `ArticleDetailPage` mirrors `CustomerDetailPage`'s established view/edit-toggle
  pattern (Phase 1) — view mode by default, an "Edit" button swaps in `ArticleEditForm`.
- **Rationale**: Reuses an already-proven, already-familiar UI pattern in this codebase rather
  than inventing a new one, keeping the KB feature visually/behaviorally consistent with
  Customers and Tickets.
- **Alternatives considered**: A single always-editable form — rejected, breaks from the
  established read/edit-toggle convention used for every other detail page in this app.

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
