---
description: "Task list template for feature implementation"
---

# Tasks: Phase 6 — Knowledge Base

**Input**: Design documents from `/specs/007-knowledge-base/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story. Paths follow the existing web-application layout:
`backend/src/`, `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)

## Phase 1: Setup

**Purpose**: Prepare the new frontend feature directory this phase needs

- [X] T001 Create the `frontend/src/features/knowledge-base/` directory

**Checkpoint**: No new backend dependencies or Docker Compose service/port changes needed
(plan.md — PostgreSQL full-text search is a built-in capability).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models, migration, and scaffolding every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create `ArticleCategory` SQLAlchemy model (per data-model.md) in `backend/src/models/article_category.py`
- [X] T003 [P] Create `Article` SQLAlchemy model, including the `tags` array column and a mapped (read-only in the ORM) `search_vector` column, in `backend/src/models/article.py`
- [X] T004 [P] Create `TicketSuggestedResource` SQLAlchemy model in `backend/src/models/ticket_suggested_resource.py`
- [X] T005 Generate the Alembic migration `0007_knowledge_base` (creates `article_categories`, `articles` — with the generated `search_vector tsvector` column and a GIN index on it, per research.md — and `ticket_suggested_resources` with its `UNIQUE(ticket_id, article_id)` constraint; seeds one default `ArticleCategory`), and register the three new models in `backend/alembic/env.py`'s model-import list, in `backend/alembic/versions/`
- [X] T006 [P] Create `ArticleCategoryOut`/`ArticleCategoryCreate`, `ArticleOut`/`ArticleCreate`/`ArticleUpdate`, and `TicketSuggestedResourceOut`/`TicketSuggestedResourceCreate` schemas per contracts/kb-articles.md, kb-categories.md, ticket-suggested-resources.md in `backend/src/schemas/article.py`
- [X] T007 [P] Implement `article_category_service.py` (`list_categories`, `create_category`) in `backend/src/services/article_category_service.py` (depends on T002)
- [X] T008 [P] Create `frontend/src/features/knowledge-base/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` with the `Article`/`ArticleCategory` TypeScript interfaces (depends on T001)
- [X] T009 [P] Add a `knowledgeBase` translation namespace (list/create/detail/search/categories keys, all loading/error/empty states from the first commit) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, base schemas, and scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Author and Manage Knowledge Base Articles (Priority: P1) 🎯 MVP

**Goal**: Agents can create, list, view, and edit knowledge base articles with a category and
tags; admins can manage the category list.

**Independent Test**: Create an article, confirm it appears in the list, open it, edit it,
confirm the change persists; confirm a missing-title submission is rejected; confirm the empty
"no articles yet" state with none.

### Implementation for User Story 1

- [X] T010 [US1] Implement `article_service.py` (`create_article`, `list_articles` with no search yet, `get_article_by_id`, `update_article`) in `backend/src/services/article_service.py` (depends on T003)
- [X] T011 [US1] Implement `GET /api/kb/categories` and `POST /api/kb/categories` per contracts/kb-categories.md in `backend/src/routers/kb_articles.py` (depends on T006, T007)
- [X] T012 [US1] Implement `POST /api/kb/articles`, `GET /api/kb/articles`, `GET /api/kb/articles/{id}`, `PATCH /api/kb/articles/{id}` per contracts/kb-articles.md in `backend/src/routers/kb_articles.py` (depends on T006, T010)
- [X] T013 [US1] Wire the `kb_articles` router into the FastAPI app in `backend/src/main.py` (depends on T011, T012)
- [X] T014 [P] [US1] Add `listArticleCategories`, `createArticleCategory`, `createArticle`, `listArticles`, `getArticle`, `updateArticle` to `frontend/src/features/knowledge-base/api.ts` (depends on T008)
- [X] T015 [US1] Create `ArticleCategoryAdminPage` (list + add form) in `frontend/src/features/knowledge-base/ArticleCategoryAdminPage.tsx` (depends on T014)
- [X] T016 [US1] Create `ArticleListPage` (list, "no articles yet" empty state per FR-004) in `frontend/src/features/knowledge-base/ArticleListPage.tsx` (depends on T014)
- [X] T017 [US1] Create `ArticleCreatePage` (title/body/category/tags form, surfaces FR-002 validation errors) in `frontend/src/features/knowledge-base/ArticleCreatePage.tsx` (depends on T014)
- [X] T018 [US1] Create `ArticleDetailPage` and `ArticleEditForm` (view/edit-toggle pattern mirroring `CustomerDetailPage`, per research.md) in `frontend/src/features/knowledge-base/ArticleDetailPage.tsx` and `ArticleEditForm.tsx` (depends on T014)
- [X] T019 [US1] Wire `/kb`, `/kb/new`, `/kb/:id`, `/kb/categories` routes into `frontend/src/app/router.tsx` and add a navigation link from `TicketListPage`/`LandingPage` (depends on T015–T018)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Search the Knowledge Base (Priority: P2)

**Goal**: Agents can search articles by keyword (ranked, title-first) and filter by category.

**Independent Test**: Create articles with a keyword in different places, search for it, confirm
ranking and correct empty-search handling for no-match and stop-word-only queries.

### Implementation for User Story 2

- [X] T020 [US2] Implement `article_service.search_articles` (`websearch_to_tsquery` against `search_vector`, `ts_rank` ordering, optional `category_id` filter, blank/stop-word-only query returns `[]` per research.md/Edge Cases) in `backend/src/services/article_service.py` (depends on T010)
- [X] T021 [US2] Extend `GET /api/kb/articles` to accept `q`/`category_id` query params per contracts/kb-articles.md, delegating to `search_articles` when `q` is present in `backend/src/routers/kb_articles.py` (depends on T012, T020)
- [X] T022 [P] [US2] Add `q`/`category_id` filter options to `listArticles` in `frontend/src/features/knowledge-base/api.ts` (depends on T014)
- [X] T023 [US2] Add a search box, category filter, and "no matching articles" empty state (distinct from the "no articles yet" state) to `ArticleListPage` in `frontend/src/features/knowledge-base/ArticleListPage.tsx` (depends on T016, T022)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Link an Article to a Ticket as a Suggested Resource (Priority: P3)

**Goal**: Agents can link/view/unlink knowledge base articles on a ticket, with duplicate links
prevented.

**Independent Test**: Link an article to a ticket, confirm it appears and opens correctly;
attempt a duplicate link and confirm no duplicate is created; unlink and confirm removal; confirm
the empty state with none linked.

### Implementation for User Story 3

- [X] T024 [US3] Implement `ticket_resource_link_service.py` (`link` — catches the `UNIQUE(ticket_id, article_id)` `IntegrityError` and translates it to a 409 per FR-012/research.md, `list_for_ticket`, `unlink`) in `backend/src/services/ticket_resource_link_service.py` (depends on T004)
- [X] T025 [US3] Implement `POST/GET /api/tickets/{id}/resources` and `DELETE /api/tickets/{id}/resources/{resource_id}` per contracts/ticket-suggested-resources.md in `backend/src/routers/tickets.py` (depends on T006, T024)
- [X] T026 [P] [US3] Add `linkArticleToTicket`, `listTicketResources`, `unlinkArticleFromTicket` to `frontend/src/features/tickets/api.ts` (depends on T014)
- [X] T027 [US3] Create `SuggestedResources` (article search-and-link control, linked-articles list with links to `ArticleDetailPage`, unlink action, empty state per FR-015) in `frontend/src/features/tickets/SuggestedResources.tsx` (depends on T026)
- [X] T028 [US3] Embed `SuggestedResources` into `TicketDetailPage` in `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T027)

**Checkpoint**: All three user stories are independently functional (quickstart.md Scenario 3).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all three stories

- [X] T029 [P] Document the Phase 6 knowledge-base capabilities in `README.md`
- [X] T030 Run the full quickstart.md validation end-to-end via `docker compose up` (all three scenarios)
- [X] T031 [P] Verify every new endpoint in `backend/src/routers/kb_articles.py` and the new sub-routes in `backend/src/routers/tickets.py` requires `get_current_user` (Constitution VII)
- [X] T032 [P] Verify every new frontend component uses Tailwind classes and routes all user-visible strings through `t()`, per the established Phase 1–5 corrective

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–5)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP
- **User Story 2 (P2)**: Extends US1's `article_service.list_articles`/`ArticleListPage` with search — depends on those existing, but is independently testable once they do
- **User Story 3 (P3)**: Independent of US2; only requires `TicketDetailPage` (Phase 2) and `ArticleDetailPage` (US1) to link into

### Parallel Opportunities

- Foundational tasks marked [P] can run in parallel (T002–T004, T006–T009)
- Once Foundational completes, US3's backend work (its own service/router additions) can proceed
  in parallel with US1/US2's article work, converging only on `backend/src/schemas/article.py`
  (already created in Foundational) and `frontend/src/features/tickets/TicketDetailPage.tsx`

---

## Parallel Example: Foundational Phase

```bash
# Launch in parallel once Setup (T001) is done:
Task: "Create ArticleCategory model in backend/src/models/article_category.py"
Task: "Create Article model in backend/src/models/article.py"
Task: "Create TicketSuggestedResource model in backend/src/models/ticket_suggested_resource.py"
Task: "Implement article_category_service.py in backend/src/services/article_category_service.py"
Task: "Create frontend/src/features/knowledge-base/api.ts"
Task: "Add knowledgeBase translation namespace to both locale files"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Author and Manage Articles)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — agents can already author and browse a knowledge base

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. Add User Story 1 → validate via quickstart.md Scenario 1 (MVP!)
3. Add User Story 2 → validate via quickstart.md Scenario 2
4. Add User Story 3 → validate via quickstart.md Scenario 3
5. Phase 6: Polish, then full `docker compose up` validation of all scenarios together

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No dedicated test tasks were generated (not requested in spec.md); quickstart.md is the
  acceptance mechanism for this phase
- Commit after each task or logical group
- Stop at any checkpoint to validate a story independently
- Per Constitution VIII, no task in this list is "done" until verified running via
  `docker compose up`, not just local non-Docker tooling
- Per the Phase 1–5 correctives: reuse `shared/api.ts`, use Tailwind classes and full `t()`
  coverage from the first commit, translate duplicate-link `IntegrityError`s into clean 409s at
  the service layer rather than leaking raw DB errors
