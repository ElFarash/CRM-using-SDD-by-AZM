---
description: "Task list template for feature implementation"
---

# Tasks: Phase 7 — Customer Portal

**Input**: Design documents from `/specs/008-customer-portal/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story. Paths follow the existing web-application layout:
`backend/src/`, `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup

**Purpose**: Prepare the new frontend feature directory this phase needs

- [X] T001 Create the `frontend/src/features/portal/` directory

**Checkpoint**: No new backend dependencies or Docker Compose service/port changes needed
(plan.md — reuses the existing stack end-to-end).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema changes, JWT/auth-dependency plumbing, and scaffolding every user story
depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Add `portal_password_hash` (nullable `String(255)`) and `portal_account_created_at` (nullable `DateTime(timezone=True)`) columns to the `Customer` model in `backend/src/models/customer.py` (per data-model.md)
- [X] T003 [P] Add `csat_rating` (nullable `SmallInteger`), `csat_comment` (nullable `Text`), `csat_submitted_at` (nullable `DateTime(timezone=True)`) columns to the `Ticket` model in `backend/src/models/ticket.py` (per data-model.md)
- [X] T004 Generate the Alembic migration `0008_customer_portal` (adds the two `customers` columns and three `tickets` columns from T002/T003, plus a `CHECK (csat_rating IS NULL OR csat_rating BETWEEN 1 AND 5)` constraint on `tickets.csat_rating`) in `backend/alembic/versions/`
- [X] T005 Extend `create_access_token` in `backend/src/security/jwt.py` to accept an optional `extra_claims: dict | None` parameter merged into the JWT payload, and update `decode_access_token` (or add a helper) to return the full claim set (not just `sub`), per research.md's `typ` claim decision
- [X] T006 [P] Create `PortalAdapter(ChannelAdapter)` in `backend/src/services/channel_adapters/portal_adapter.py` — `channel_type = "portal"`, `send()` returns `DeliveryResult(status="logged")`, `receive()` raises `NotImplementedError` (never invoked — portal intake is via authenticated router, not webhook), per research.md
- [X] T007 Register `"portal": PortalAdapter()` in `backend/src/services/channel_adapters/registry.py` ADAPTERS dict (depends on T006)
- [X] T008 [P] Create `backend/src/schemas/portal.py` with `PortalSignupRequest`, `PortalLoginRequest`, `TokenResponse`, `PortalCustomerOut`, `PortalTicketCreate`, `PortalTicketSummaryOut`, `PortalTicketOut`, `PortalChannelMessageOut`, `PortalReplyCreate`, `PortalRatingCreate`, `PortalArticleSummaryOut`, `PortalArticleOut` per contracts/portal-auth.md, portal-tickets.md, portal-kb.md
- [X] T009 Create `backend/src/routers/portal.py` with a `get_current_customer` dependency (decodes the Bearer token, requires `typ == "customer"` per research.md, loads the `Customer` row, 401 on failure) and register an (initially empty) `router = APIRouter(prefix="/api/portal")` in `backend/src/main.py` (depends on T005)
- [X] T010 [P] Create `frontend/src/features/portal/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` with the portal TypeScript interfaces mirroring T008's schemas (depends on T001)
- [X] T011 [P] Add a `portal` translation namespace (auth/tickets/kb/csat keys, all loading/error/empty states from the first commit) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, JWT plumbing, adapter registration, base schemas,
and scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Customer Signs Up and Signs In (Priority: P1) 🎯 MVP

**Goal**: A customer can create a portal account (linking to an existing Customer record by
email when one exists) and sign in/out, separate from staff auth.

**Independent Test**: Register a new portal account, sign out, sign back in; confirm a
duplicate-email signup and a wrong-password login are both rejected with clear errors.

### Implementation for User Story 1

- [X] T012 [US1] Implement `portal_auth_service.py` in `backend/src/services/portal_auth_service.py`: `signup(session, email, password, name)` (reuses the find-by-email logic pattern from `intake_service.find_or_create_customer` — find existing `Customer` by email, 409 if `portal_password_hash` already set, else create-or-attach and hash the password via `hash_password`) and `authenticate(session, email, password)` (verify via `verify_password`, return `None` on any failure) per contracts/portal-auth.md
- [X] T013 [US1] Implement `POST /api/portal/auth/signup`, `POST /api/portal/auth/login`, `POST /api/portal/auth/logout`, `GET /api/portal/auth/me` in `backend/src/routers/portal.py`, minting tokens via `create_access_token(subject=str(customer.id), extra_claims={"typ": "customer"})` (depends on T009, T012)
- [X] T014 [P] [US1] Create `frontend/src/features/portal/PortalAuthContext.tsx` — separate token storage key (`portal_access_token`) from the staff `AuthContext`, `signUp`/`signIn`/`signOut`, hydrates from `GET /api/portal/auth/me` on load (depends on T010)
- [X] T015 [P] [US1] Create `frontend/src/features/portal/PortalSignUpPage.tsx` and `PortalSignInPage.tsx` — Tailwind-styled, fully translated forms with inline validation errors (depends on T011, T014)
- [X] T016 [US1] Create `frontend/src/features/portal/PortalLayout.tsx` (nav + sign-out button, wraps protected portal routes, redirects to sign-in when unauthenticated) (depends on T014)
- [X] T017 [US1] Mount `/portal/sign-up`, `/portal/sign-in`, and a protected `/portal/*` area wrapped in `PortalLayout` in `frontend/src/app/router.tsx`, alongside (not nested inside) the existing staff routes (depends on T015, T016)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable
independently — sign-up, sign-in, sign-out, and duplicate/wrong-password rejection all work.

---

## Phase 4: User Story 2 - Customer Submits and Tracks a Ticket (Priority: P1)

**Goal**: A signed-in customer can submit a ticket, see all their tickets with status, open one
to view/reply to its thread, and cannot access another customer's ticket.

**Independent Test**: Submit a ticket, confirm it appears in "My Tickets" with status "Open",
open it and view the thread, reply and confirm the reply appears; confirm another customer's
ticket ID returns 404.

### Implementation for User Story 2

- [X] T018 [US2] Implement `portal_ticket_service.py` in `backend/src/services/portal_ticket_service.py`: `submit_ticket(session, customer, title, description)` (calls `ticket_service.create_ticket` then `channel_message_service.create(..., channel_type="portal", direction="inbound", actor_id=None)`), `list_my_tickets(session, customer)`, `get_my_ticket(session, customer, ticket_id)` (404 if not owned), `reply_to_my_ticket(session, customer, ticket_id, body)` (delegates to `intake_service.append_to_ticket(..., channel_type="portal", sender_identifier=customer.email)`) per contracts/portal-tickets.md (depends on T007)
- [X] T019 [US2] Implement `POST /api/portal/tickets`, `GET /api/portal/tickets`, `GET /api/portal/tickets/{ticket_id}`, `POST /api/portal/tickets/{ticket_id}/reply` in `backend/src/routers/portal.py`, all behind `get_current_customer` (depends on T009, T018)
- [X] T020 [P] [US2] Create `frontend/src/features/portal/SubmitTicketPage.tsx` — title/description form with client-side required-field validation (depends on T010, T016)
- [X] T021 [P] [US2] Create `frontend/src/features/portal/MyTicketsPage.tsx` — list with status badges, empty state when no tickets exist (depends on T010, T016)
- [X] T022 [US2] Create `frontend/src/features/portal/PortalTicketDetailPage.tsx` — thread view (chronological, distinguishing "You" vs. staff author) and a reply box (depends on T010, T016)
- [X] T023 [US2] Add `/portal/tickets/new`, `/portal/tickets`, `/portal/tickets/:id` routes (inside the protected `/portal/*` area) in `frontend/src/app/router.tsx` (depends on T017, T020, T021, T022)

**Checkpoint**: User Stories 1 AND 2 both work independently — a customer can sign up, submit a
ticket, track it, and converse with an agent through it.

---

## Phase 5: User Story 3 - Customer Browses and Searches the Knowledge Base (Priority: P2)

**Goal**: A signed-in customer can browse or search published knowledge base articles from the
portal, reusing Phase 6's ranked full-text search.

**Independent Test**: Search the portal KB for a keyword known to match an article's title;
confirm it's returned; browse without searching and confirm the full list appears.

### Implementation for User Story 3

- [X] T024 [US3] Implement `GET /api/portal/kb/articles` (delegates to `article_service.search_articles` when `q` is present, else `article_service.list_articles`, projected to the narrower `PortalArticleSummaryOut`/`PortalArticleOut` shapes) and `GET /api/portal/kb/articles/{article_id}` in `backend/src/routers/portal.py`, behind `get_current_customer` (depends on T009)
- [X] T025 [P] [US3] Create `frontend/src/features/portal/PortalKbListPage.tsx` — search box + browsable list, empty state for no matches (depends on T010, T016)
- [X] T026 [P] [US3] Create `frontend/src/features/portal/PortalKbArticlePage.tsx` — full article read view (depends on T010, T016)
- [X] T027 [US3] Add `/portal/kb`, `/portal/kb/:id` routes (inside the protected `/portal/*` area) in `frontend/src/app/router.tsx` (depends on T017, T025, T026)

**Checkpoint**: User Stories 1, 2, AND 3 all work independently.

---

## Phase 6: User Story 4 - Customer Rates a Closed Ticket (Priority: P3)

**Goal**: A customer is prompted once per closure to leave a 1–5 CSAT rating and optional
comment on a closed ticket they own.

**Independent Test**: Close a ticket as an agent, confirm the portal prompts the owning
customer for a rating on next view, submit one, confirm a second submission is rejected and
revisiting shows the stored rating instead of the prompt.

### Implementation for User Story 4

- [X] T028 [US4] Implement `csat_service.py` in `backend/src/services/csat_service.py`: `submit_rating(session, customer, ticket_id, rating, comment)` — 404 if not owned, 409 if `status != "closed"`, 409 if `csat_submitted_at IS NOT NULL`, else sets `csat_rating`/`csat_comment`/`csat_submitted_at` and commits, per contracts/portal-tickets.md
- [X] T029 [US4] Add the re-closure CSAT-clear rule to `ticket_service.change_status` in `backend/src/services/ticket_service.py`: when `new_status == "closed"` and `old_status != "closed"` and the ticket's existing `csat_submitted_at IS NOT NULL`, reset `csat_rating`/`csat_comment`/`csat_submitted_at` to `NULL` in the same transaction, per research.md/data-model.md
- [X] T030 [US4] Implement `POST /api/portal/tickets/{ticket_id}/rating` in `backend/src/routers/portal.py`, behind `get_current_customer` (depends on T009, T028); ensure `GET /api/portal/tickets/{ticket_id}` (T019) includes `csat_rating`/`csat_comment`/`csat_submitted_at` in its response
- [X] T031 [US4] Create `frontend/src/features/portal/CsatRatingForm.tsx` (1–5 selector + optional comment) and embed it in `PortalTicketDetailPage.tsx`, shown only when `status === "closed" && csat_submitted_at === null`; shows the stored rating (read-only) when already submitted (depends on T022, T030)

**Checkpoint**: All four user stories are independently functional — the full Phase 7 happy
path from spec.md works end-to-end.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final verification and documentation, spanning all user stories

- [X] T032 [P] Update `README.md` with a Phase 7 paragraph describing customer portal capabilities (sign-up/in, ticket self-service, KB browse/search, CSAT) and the `/portal` entry point
- [X] T033 Run the full quickstart.md validation end-to-end via `docker compose up` (all four scenarios), fixing any issues found
- [X] T034 Mark all tasks in this file `[X]` once verified

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion — no dependency on other stories
- **User Story 2 (Phase 4)**: Depends on Foundational completion; needs a signed-in customer (US1's auth) to be testable end-to-end, but its backend/service code has no code dependency on US1 beyond `get_current_customer` (built in Foundational)
- **User Story 3 (Phase 5)**: Depends on Foundational completion; independent of US1/US2 beyond auth
- **User Story 4 (Phase 6)**: Depends on Foundational completion and on US2 existing (a ticket to close/rate) — the only story with a real functional dependency on another story
- **Polish (Phase 7)**: Depends on all four user stories being complete

### Parallel Opportunities

- T002/T003 (model field additions) in parallel
- T006, T008, T010, T011 in parallel (different files) once their individual prerequisites land
- Within US1: T014 → T015 sequentially per-file, but T015's two page files and T011's locale
  files can be authored in parallel with each other
- Within US2/US3: the `[P]`-marked page components (T020/T021, T025/T026) can be built in
  parallel since they're separate files with no cross-dependency

---

## Parallel Example: Foundational Phase

```bash
# Launch independent Foundational tasks together:
Task: "Add portal_password_hash/portal_account_created_at columns to Customer model in backend/src/models/customer.py"
Task: "Add csat_rating/csat_comment/csat_submitted_at columns to Ticket model in backend/src/models/ticket.py"
Task: "Create PortalAdapter in backend/src/services/channel_adapters/portal_adapter.py"
Task: "Create backend/src/schemas/portal.py"
Task: "Create frontend/src/features/portal/api.ts"
Task: "Add portal translation namespace to en/ar translation.json"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test sign-up/sign-in/sign-out independently
5. Deploy/demo if ready — a customer can create and access a portal identity, even with no
   ticket/KB/CSAT capability yet

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (core self-service loop complete)
4. Add User Story 3 → Test independently → Deploy/Demo (self-service deflection added)
5. Add User Story 4 → Test independently → Deploy/Demo (CSAT capture added)
6. Each story adds value without breaking previous stories

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No test tasks generated (not requested in spec.md); quickstart.md (T033) is the validation
  gate before this phase is considered done, per Constitution VIII
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
