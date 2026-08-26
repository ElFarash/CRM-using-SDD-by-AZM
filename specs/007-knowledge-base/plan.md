# Implementation Plan: Phase 6 — Knowledge Base

**Branch**: `007-knowledge-base` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-knowledge-base/spec.md`

## Summary

Let agents author, browse, search, and link knowledge base articles. A new `Article` model
(title, body, category, free-text tags) with its own dedicated `ArticleCategory` (kept separate
from Ticket Management's `TicketCategory` per spec.md Assumptions) is searchable via PostgreSQL's
built-in full-text search (a generated `tsvector` column + GIN index, ranked with `ts_rank`) — no
external search engine, matching the project plan. A `TicketSuggestedResource` join table lets
agents manually link articles to tickets, deduplicated at the database level. Delivered as new
FastAPI routers/services/models alongside the existing code and new React feature screens under
`frontend/src/features/knowledge-base/`, plus a small addition to the existing ticket detail
view. No changes to the fixed stack, ports, or `docker-compose.yml` topology (Constitution I,
VIII). Kept to the thinnest working slice per Constitution II: no rich-text WYSIWYG editor
requirement, no article deletion, no per-author permissions, no external search infrastructure.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–5 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, PostgreSQL, React + Vite + Tailwind + react-i18next, `frontend/src/shared/api.ts`) — no
new primary dependency is required. Full-text search uses PostgreSQL's native `tsvector`/
`ts_rank`/`websearch_to_tsquery` (built into every PostgreSQL installation, no extension needed).

**Storage**: PostgreSQL, extending the schema with `article_categories`, `articles` (including a
generated `search_vector tsvector` column with a GIN index), and `ticket_suggested_resources`
tables.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees, plus a small addition to the existing ticket detail view.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (article creation < 1 min, search result < 15s, link reflected < 2s).

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); layered routers→services→models/schemas structure, Tailwind + full i18next
coverage on new UI (Constitution V, per the established correctives); every new endpoint requires
`get_current_user` — this phase introduces no new unauthenticated surface (Constitution VII); no
changes to `docker-compose.yml` service topology or fixed ports (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as prior phases; article
volume assumed small-to-moderate (a POC-scale internal KB, not a large public help center).
Scope is: article CRUD (create/list/view/edit, no delete per spec.md Assumptions), category
admin (view + add, consistent with Ticket Management's lookup-table precedent), full-text search
with category filter, and ticket↔article linking (link/list/unlink). No AI-driven suggestion, no
rich-text editor toolchain, no per-author permissions — all deferred per spec.md Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack; PostgreSQL full-text search is a built-in capability of the already-fixed database, not a new technology. | PASS |
| II. POC-First | No WYSIWYG rich-text editor, no external search engine, no tag-management/autocomplete system, no article versioning/approval workflow, no soft-delete — plain CRUD + one search query + one join table. | PASS |
| III. Strict Phased Development | This is Phase 6 per PLAN.md; no later-phase work (AI-driven automatic suggestion, Customer Portal KB browsing) pulled forward — both explicitly deferred per spec.md Assumptions. | PASS |
| IV. Department/Branch First-Class | `Article`/`ArticleCategory`/`TicketSuggestedResource` don't need their own department/branch reference — knowledge base content is organization-wide by nature in this phase (no per-department KB partitioning was requested); `TicketSuggestedResource` scopes through the `Ticket` it links, which already carries department/branch. | PASS |
| V. Layered Code Organization | Backend: `routers/kb_articles.py`, `routers/kb_categories.py` → `services/article_service.py`, `services/article_category_service.py`, `services/ticket_resource_link_service.py` → `models/article.py`, `models/article_category.py`, `models/ticket_suggested_resource.py` + `schemas/*`. Frontend: `features/knowledge-base/`, all Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | All new tables ship via one new Alembic migration; no channel adapters involved in this phase (N/A). | PASS |
| VII. Security Baseline | Every new endpoint gated by `get_current_user`; no secrets introduced; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes/port changes; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/007-knowledge-base/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── models/
│   │   ├── article_category.py          # NEW
│   │   ├── article.py                   # NEW
│   │   └── ticket_suggested_resource.py # NEW
│   ├── schemas/
│   │   └── article.py                   # NEW — categories, articles, and link schemas together
│   ├── routers/
│   │   └── kb_articles.py               # NEW — articles, categories, and the /tickets/{id}/resources sub-routes
│   ├── services/
│   │   ├── article_category_service.py     # NEW
│   │   ├── article_service.py              # NEW — CRUD + full-text search
│   │   └── ticket_resource_link_service.py # NEW — link/list/unlink, dedup guard
│   ├── routers/tickets.py               # MODIFIED — add suggested-resources sub-routes (or kept in kb_articles.py, see research.md)
│   └── main.py                          # MODIFIED — register kb_articles router
├── alembic/versions/
│   └── 0007_knowledge_base.py           # NEW
└── tests/

frontend/
├── src/
│   ├── features/
│   │   └── knowledge-base/               # NEW
│   │       ├── api.ts
│   │       ├── ArticleListPage.tsx        # list + search + category filter
│   │       ├── ArticleCreatePage.tsx
│   │       ├── ArticleDetailPage.tsx      # view + edit toggle (mirrors CustomerDetailPage's pattern)
│   │       ├── ArticleEditForm.tsx
│   │       └── ArticleCategoryAdminPage.tsx
│   ├── features/tickets/
│   │   ├── api.ts                            # MODIFIED — suggested-resource link/list/unlink calls
│   │   ├── SuggestedResources.tsx            # NEW — embedded in TicketDetailPage
│   │   └── TicketDetailPage.tsx              # MODIFIED — embed SuggestedResources
│   ├── locales/{en,ar}/translation.json    # MODIFIED — add knowledgeBase keys
│   └── app/router.tsx                      # MODIFIED — add /kb routes
```

**Structure Decision**: Extends the existing web-application structure with a `knowledge-base`
vertical slice, plus a small additive `SuggestedResources` piece inside the existing `tickets`
feature, following the same routers→services→models/schemas layering and feature-folder
convention (Constitution V). No new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
