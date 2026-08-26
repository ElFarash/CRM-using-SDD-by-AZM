---
description: "Task list template for feature implementation"
---

# Tasks: Phase 2 — Ticket Management

**Input**: Design documents from `/specs/003-ticket-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story. Paths follow the existing web-application layout:
`backend/src/`, `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Phase 1: Setup

**Purpose**: Prepare the frontend feature directory this phase needs

- [X] T001 Create the `frontend/src/features/tickets/` directory

**Checkpoint**: No new backend infra or Docker services are required this phase (plan.md); ready
for foundational model/schema work.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models, migration, seed data, and shared services every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create `TicketCategory` SQLAlchemy model (per data-model.md) in `backend/src/models/ticket_category.py`
- [X] T003 [P] Create `TicketPriority` SQLAlchemy model (with unique `sort_order`) in `backend/src/models/ticket_priority.py`
- [X] T004 Create `Ticket` SQLAlchemy model (status enum, `is_escalated`, all FKs per data-model.md) in `backend/src/models/ticket.py` (depends on T002, T003, and the existing `Customer`/`User`/`Department`/`Branch` models)
- [X] T005 Create `TicketEvent` SQLAlchemy model in `backend/src/models/ticket_event.py` (depends on T004)
- [X] T006 Generate the Alembic migration `0003_ticket_management` creating `ticket_categories`, `ticket_priorities`, `tickets`, `ticket_events` tables, and seeding the default categories (General, Billing, Technical) and priorities (Low=1, Medium=2, High=3, Urgent=4) per FR-017, in `backend/alembic/versions/` (depends on T002–T005)
- [X] T007 [P] Create base Pydantic schemas (`TicketCategoryOut`, `TicketPriorityOut`, `CustomerRefOut`, `AssigneeOut`, `TicketOut`) per contracts/tickets.md in `backend/src/schemas/ticket.py`
- [X] T008 [P] Implement `ticket_event_service.py` (`record_event(session, ticket, event_type, description, actor_id)`, `list_events(session, ticket_id)`) per research.md in `backend/src/services/ticket_event_service.py` (depends on T005)
- [X] T009 [P] Create `frontend/src/features/tickets/api.ts` importing `apiRequest`/`apiDownload` from `frontend/src/shared/api.ts` (per the Phase 1 correction — no new fetch wrapper) with the `Ticket`/`TicketEvent`/lookup TypeScript interfaces (depends on T001)
- [X] T010 [P] Add a `tickets` translation namespace (list/create/detail/status/assignment/history/lookups keys, including loading/error states from the first commit per the Phase 1 correction) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, seed data, event-recording helper, and scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Create and View Tickets (Priority: P1) 🎯 MVP

**Goal**: An agent can create a ticket for an existing customer with category/priority, then
find and view it in a list and detail view.

**Independent Test**: Create a ticket, confirm a missing-title submission is rejected, confirm
the ticket appears in the list with status "Open", and open its detail view.

### Implementation for User Story 1

- [X] T011 [US1] Implement `ticket_service.create_ticket` (validates category/priority/customer exist, sets `status="open"`, calls `ticket_event_service.record_event` for the `created` event per FR-001–FR-003) in `backend/src/services/ticket_service.py` (depends on T004, T006, T008)
- [X] T012 [US1] Implement `ticket_service.list_tickets` with `status`/`category_id`/`priority_id`/`assignee_id` filters and an escaped `q` free-text filter (reusing the `_escape_like` pattern from `backend/src/services/customer_service.py`, per research.md) in `backend/src/services/ticket_service.py` (depends on T011)
- [X] T013 [US1] Implement `ticket_service.get_ticket_by_id` (raises 404) in `backend/src/services/ticket_service.py` (depends on T011)
- [X] T014 [US1] Implement the tickets router: `POST /api/tickets`, `GET /api/tickets`, `GET /api/tickets/{id}` per contracts/tickets.md, gated by `get_current_user`, in `backend/src/routers/tickets.py` (depends on T007, T011–T013)
- [X] T015 [US1] Wire the tickets router into the FastAPI app in `backend/src/main.py` (depends on T014)
- [X] T016 [P] [US1] Add `createTicket`, `listTickets`, `getTicket` to `frontend/src/features/tickets/api.ts` (depends on T009)
- [X] T017 [P] [US1] Create `TicketListPage` with status/category/priority filters, a search box, and an explicit "no tickets yet" empty state (FR-006), styled with Tailwind and fully translated, in `frontend/src/features/tickets/TicketListPage.tsx`
- [X] T018 [P] [US1] Create `TicketCreatePage` form (customer/category/priority selects populated from their list endpoints, title/description) surfacing FR-002 validation errors, in `frontend/src/features/tickets/TicketCreatePage.tsx`
- [X] T019 [US1] Create `TicketDetailPage` rendering the ticket's core fields and linked customer in `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T016)
- [X] T020 [US1] Wire `/tickets`, `/tickets/new`, `/tickets/:id` routes into `frontend/src/app/router.tsx` and add a navigation link from `frontend/src/app/LandingPage.tsx` (depends on T017–T019)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Assign a Ticket to an Agent (Priority: P2)

**Goal**: An agent can assign or reassign a ticket to an active user from a dropdown.

**Independent Test**: Assign an unassigned ticket to a user, confirm it's shown as assignee;
reassign to a different user, confirm only the new one shows; attempt to assign to an inactive
user and confirm rejection.

### Implementation for User Story 2

- [X] T021 [US2] Implement a minimal `GET /api/users` endpoint (per contracts/users.md, needed for the assignment dropdown — no user-listing endpoint exists yet) in `backend/src/routers/users.py`, backed by a small query in a new `backend/src/services/user_service.py` (depends on the existing `User` model)
- [X] T022 [US2] Wire the users router into the FastAPI app in `backend/src/main.py` (depends on T021)
- [X] T023 [US2] Implement `ticket_service.assign_ticket` (validates target user exists and `is_active`, records an `assigned` event per FR-008–FR-010) in `backend/src/services/ticket_service.py` (depends on T011, T008)
- [X] T024 [US2] Implement `PATCH /api/tickets/{id}/assignment` per contracts/tickets.md in `backend/src/routers/tickets.py` (depends on T014, T023)
- [X] T025 [P] [US2] Add `listUsers`/`assignTicket` to `frontend/src/features/tickets/api.ts` (depends on T016, T021)
- [X] T026 [US2] Create `TicketAssignmentControl` (dropdown of active users, current assignee display) in `frontend/src/features/tickets/TicketAssignmentControl.tsx` (depends on T025)
- [X] T027 [US2] Embed `TicketAssignmentControl` into `TicketDetailPage` and show the assignee in `TicketListPage`'s rows in `frontend/src/features/tickets/TicketDetailPage.tsx` and `frontend/src/features/tickets/TicketListPage.tsx` (depends on T019, T017, T026)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Manage Ticket Status Workflow (Priority: P3)

**Goal**: An agent can move a ticket through Open → In Progress → Resolved → Closed (with reopen
from Resolved/Closed back to In Progress) and independently toggle an escalation flag.

**Independent Test**: Move a ticket through the full sequence, confirm an invalid transition is
rejected, reopen a closed ticket, and toggle escalation on/off independent of status.

### Implementation for User Story 3

- [X] T028 [US3] Implement the `ALLOWED_TRANSITIONS` table and `ticket_service.change_status` (validates against it, records a `status_changed` event per FR-011, FR-012) in `backend/src/services/ticket_service.py` (depends on T011, T008)
- [X] T029 [US3] Implement `ticket_service.set_escalation` (toggles `is_escalated`, independent of status, per FR-013) in `backend/src/services/ticket_service.py` (depends on T011)
- [X] T030 [US3] Implement `PATCH /api/tickets/{id}/status` and `PATCH /api/tickets/{id}/escalation` per contracts/tickets.md in `backend/src/routers/tickets.py` (depends on T014, T028, T029)
- [X] T031 [P] [US3] Add `changeTicketStatus`/`setTicketEscalation` to `frontend/src/features/tickets/api.ts` (depends on T016)
- [X] T032 [US3] Create `TicketStatusControl` (status action buttons limited to legal transitions, escalation toggle) in `frontend/src/features/tickets/TicketStatusControl.tsx` (depends on T031)
- [X] T033 [US3] Embed `TicketStatusControl` into `TicketDetailPage` and show status/escalation indicators in `TicketListPage`'s rows in `frontend/src/features/tickets/TicketDetailPage.tsx` and `frontend/src/features/tickets/TicketListPage.tsx` (depends on T019, T017, T032)

**Checkpoint**: User Stories 1–3 all work independently (quickstart.md Scenario 3).

---

## Phase 6: User Story 4 - View Ticket History (Priority: P4)

**Goal**: An agent can view a chronological, append-only timeline of everything that has
happened to a ticket.

**Independent Test**: Perform a status change and an assignment on a ticket, then confirm both
appear as distinct, correctly-ordered, correctly-attributed entries alongside the creation
entry, and confirm no edit/delete path exists anywhere.

### Implementation for User Story 4

- [X] T034 [P] [US4] Create `TicketEventOut` schema per contracts/ticket-events.md in `backend/src/schemas/ticket.py`
- [X] T035 [US4] Implement `GET /api/tickets/{id}/events` — no PATCH/DELETE route, per FR-016 — in `backend/src/routers/tickets.py` (depends on T034, T008)
- [X] T036 [P] [US4] Add `listTicketEvents` to `frontend/src/features/tickets/api.ts` (depends on T016)
- [X] T037 [US4] Create `TicketHistory` component (chronological timeline, no edit/delete controls) in `frontend/src/features/tickets/TicketHistory.tsx` (depends on T036)
- [X] T038 [US4] Embed `TicketHistory` as a tab/section on `TicketDetailPage` in `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T019, T037)

**Checkpoint**: User Stories 1–4 all work independently (quickstart.md Scenario 4).

---

## Phase 7: User Story 5 - Manage Ticket Categories and Priorities (Priority: P5)

**Goal**: An administrator can add and remove ticket categories/priorities, with removal blocked
while still in use.

**Independent Test**: Add a new category, confirm it's immediately selectable on ticket
creation; attempt to delete an in-use category and confirm rejection; delete an unused one and
confirm success.

### Implementation for User Story 5

- [X] T039 [P] [US5] Create `TicketCategoryCreate`/`TicketPriorityCreate` schemas per contracts/ticket-lookups.md in `backend/src/schemas/ticket.py`
- [X] T040 [US5] Implement `ticket_lookup_service.py` (`list_categories`, `create_category`, `delete_category` with the in-use guard; the same three functions for priorities, including `sort_order` uniqueness) per research.md in `backend/src/services/ticket_lookup_service.py` (depends on T002, T003)
- [X] T041 [US5] Implement `GET/POST /api/ticket-categories`, `DELETE /api/ticket-categories/{id}`, `GET/POST /api/ticket-priorities`, `DELETE /api/ticket-priorities/{id}` per contracts/ticket-lookups.md in `backend/src/routers/tickets.py` (or a new `backend/src/routers/ticket_lookups.py` if preferred for readability) (depends on T039, T040)
- [X] T042 Wire the ticket-lookups router into the FastAPI app in `backend/src/main.py` if implemented as a separate router file (depends on T041)
- [X] T043 [P] [US5] Add `listTicketCategories`/`createTicketCategory`/`deleteTicketCategory` and the priority equivalents to `frontend/src/features/tickets/api.ts` (depends on T009)
- [X] T044 [US5] Create `TicketLookupAdminPage` (two simple lists with add-form and delete button, surfacing the in-use rejection message) in `frontend/src/features/tickets/TicketLookupAdminPage.tsx` (depends on T043)
- [X] T045 [US5] Wire a `/ticket-settings` (or similar) route into `frontend/src/app/router.tsx` and link to it from `TicketListPage` or `LandingPage` (depends on T044)

**Checkpoint**: All five user stories are independently functional (quickstart.md Scenario 5).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all five stories

- [X] T046 [P] Document the Phase 2 ticket-management capabilities in `README.md`
- [X] T047 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios)
- [X] T048 [P] Verify every new endpoint in `backend/src/routers/tickets.py` and `backend/src/routers/users.py` is gated by `get_current_user`, consistent with the established auth pattern
- [X] T049 [P] Verify every new frontend component uses Tailwind classes and routes all user-visible strings through `t()` — no inline `style={{...}}` or hardcoded English left behind, per the Phase 1 corrective encoded in plan.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–7)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP
- **User Story 2 (P2)**: Builds on the `TicketDetailPage`/`TicketListPage` shells from US1, plus its own new `GET /api/users` endpoint; independently testable once US1 exists
- **User Story 3 (P3)**: Independent of US2; only requires the `TicketDetailPage`/`TicketListPage` shells from US1
- **User Story 4 (P4)**: Independent of US2/US3; only requires the `TicketDetailPage` shell from US1 (though it's most useful to test after US2/US3 have produced events to display)
- **User Story 5 (P5)**: Independent of US2/US3/US4; only requires the `TicketCategory`/`TicketPriority` models and `TicketCreatePage` from US1/Foundational to demonstrate immediate selectability

### Parallel Opportunities

- Foundational tasks marked [P] can run in parallel (T002–T003, T007–T010)
- Once Foundational completes, US2's backend work (new `users` router) and US3/US4/US5's backend
  work can proceed in parallel by different developers, each touching its own service/schema
  file, converging only on the shared `backend/src/routers/tickets.py` and
  `TicketDetailPage.tsx`/`TicketListPage.tsx` files
- Within each story, schema/API-client tasks marked [P] can run in parallel with each other

---

## Parallel Example: Foundational Phase

```bash
# Launch in parallel once Setup (T001) is done:
Task: "Create TicketCategory model in backend/src/models/ticket_category.py"
Task: "Create TicketPriority model in backend/src/models/ticket_priority.py"
Task: "Create base Pydantic schemas in backend/src/schemas/ticket.py"
Task: "Implement ticket_event_service.py in backend/src/services/ticket_event_service.py"
Task: "Create frontend/src/features/tickets/api.ts"
Task: "Add tickets translation namespace to both locale files"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Create and View Tickets)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — agents can already log and find tickets

### Incremental Delivery

1. Setup + Foundational → foundation ready (schema + seeded lookups)
2. Add User Story 1 → validate via quickstart.md Scenario 1 (MVP!)
3. Add User Story 2 → validate via quickstart.md Scenario 2
4. Add User Story 3 → validate via quickstart.md Scenario 3
5. Add User Story 4 → validate via quickstart.md Scenario 4
6. Add User Story 5 → validate via quickstart.md Scenario 5
7. Phase 8: Polish, then full `docker compose up` validation of all scenarios together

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
- Per the Phase 1 code review's corrective findings (now encoded in plan.md/research.md): reuse
  `shared/api.ts`, escape all `ILIKE` search input, avoid blocking I/O on async paths, use
  Tailwind classes and full `t()` coverage from the first commit — do not defer these to a later
  cleanup pass
