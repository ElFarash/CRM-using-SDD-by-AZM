---
description: "Task list template for feature implementation"
---

# Tasks: Phase 3 — Agent Dashboard

**Input**: Design documents from `/specs/004-agent-dashboard/`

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

**Purpose**: Prepare the new frontend feature directories this phase needs

- [X] T001 Create the `frontend/src/features/dashboard/`, `frontend/src/features/tasks/`, and `frontend/src/features/quick-replies/` directories

**Checkpoint**: No new backend infra or Docker services are required this phase (plan.md); ready
for foundational model/schema work.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models, migration, and scaffolding every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create `Task` SQLAlchemy model (per data-model.md) in `backend/src/models/task.py`
- [X] T003 [P] Create `TicketComment` SQLAlchemy model in `backend/src/models/ticket_comment.py`
- [X] T004 [P] Create `QuickReply` SQLAlchemy model in `backend/src/models/quick_reply.py`
- [X] T005 Generate the Alembic migration `0004_agent_dashboard` creating `tasks`, `ticket_comments`, `quick_replies` tables in `backend/alembic/versions/`, and register the three new models in `backend/alembic/env.py`'s model-import list (depends on T002–T004)
- [X] T006 [P] Create `TaskCreate`/`TaskCompletionUpdate`/`TaskOut` schemas per contracts/tasks.md in `backend/src/schemas/task.py`
- [X] T007 [P] Add `TicketCommentCreate`/`TicketCommentOut` schemas per contracts/ticket-comments.md to the existing `backend/src/schemas/ticket.py`
- [X] T008 [P] Create `QuickReplyCreate`/`QuickReplyOut` schemas per contracts/quick-replies.md in `backend/src/schemas/quick_reply.py`
- [X] T009 [P] Create `frontend/src/features/dashboard/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` (per the established Phase 1/2 pattern) with the `DashboardResponse` TypeScript interface
- [X] T010 [P] Create `frontend/src/features/tasks/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` with the `Task` TypeScript interface
- [X] T011 [P] Create `frontend/src/features/quick-replies/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` with the `QuickReply` TypeScript interface
- [X] T012 [P] Add `dashboard`, `tasks`, `ticketComments`, and `quickReplies` translation namespaces (all loading/error/empty states from the first commit, per the Phase 1 corrective) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, base schemas, and scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - My Tickets Dashboard (Priority: P1) 🎯 MVP

**Goal**: An agent lands on a dashboard showing only their assigned tickets plus status/priority
counts.

**Independent Test**: Sign in as an agent with assigned tickets, confirm only those appear with
correct counts; sign in as an agent with none, confirm the empty state; open a ticket from the
dashboard and confirm it lands on the existing Phase 2 detail view.

### Implementation for User Story 1

- [X] T013 [US1] Implement `dashboard_service.get_dashboard(session, agent_id)` (reuses `ticket_service.list_tickets(assignee_id=agent_id)`, computes zero-filled `counts_by_status`/`counts_by_priority` in Python per research.md) in `backend/src/services/dashboard_service.py` (depends on Phase 2's `ticket_service`)
- [X] T014 [US1] Implement `GET /api/dashboard` per contracts/dashboard.md, gated by `get_current_user`, in `backend/src/routers/dashboard.py` (depends on T013)
- [X] T015 [US1] Wire the dashboard router into the FastAPI app in `backend/src/main.py` (depends on T014)
- [X] T016 [P] [US1] Add `getDashboard` to `frontend/src/features/dashboard/api.ts` (depends on T009)
- [X] T017 [US1] Create `DashboardPage` (My Tickets list reusing the ticket-row styling from `TicketListPage`, status/priority count summary, explicit "no tickets assigned" empty state per FR-003) in `frontend/src/features/dashboard/DashboardPage.tsx` (depends on T016)
- [X] T018 [US1] Wire a `/dashboard` route into `frontend/src/app/router.tsx` and make it the primary "go to work" link from `frontend/src/app/LandingPage.tsx` (depends on T017)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Customer Info Panel in Ticket Detail (Priority: P2)

**Goal**: An agent sees a customer summary panel (contact details, recent notes, other tickets)
embedded directly in the ticket detail view.

**Independent Test**: Open a ticket linked to a customer with notes and another ticket, confirm
all three sections render without navigating away; open one linked to a customer with neither,
confirm independent empty states per section.

### Implementation for User Story 2

- [X] T019 [US2] Add an optional `customer_id` filter to `ticket_service.list_tickets` and the `GET /api/tickets` router parameter per contracts/tickets-filter.md in `backend/src/services/ticket_service.py` and `backend/src/routers/tickets.py`
- [X] T020 [P] [US2] Add a `customer_id` option to `listTickets`'s filters in `frontend/src/features/tickets/api.ts` (depends on T019; the `TicketListFilters` type already exists from Phase 2 — extend it)
- [X] T021 [US2] Create `CustomerInfoPanel` (contact details via the existing `getCustomer`, recent notes via the existing `listNotes` capped to the most recent few client-side, other tickets via the new `customer_id` filter — each section with its own empty state) in `frontend/src/features/tickets/CustomerInfoPanel.tsx` (depends on T020)
- [X] T022 [US2] Embed `CustomerInfoPanel` into `TicketDetailPage` in `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T021)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Tasks & Reminders (Priority: P3)

**Goal**: An agent creates personal tasks with due dates, optionally linked to a ticket/
customer, and checks them off from a list.

**Independent Test**: Create a task, confirm it appears incomplete; mark it complete, confirm
the change; view with no tasks, confirm the empty state.

### Implementation for User Story 3

- [X] T023 [US3] Implement `task_service.py` (`create_task`, `list_tasks` scoped to `owner_id`, `set_completion` — 404s if the task doesn't belong to the caller, per research.md) in `backend/src/services/task_service.py` (depends on T002)
- [X] T024 [US3] Implement `POST /api/tasks`, `GET /api/tasks`, `PATCH /api/tasks/{id}/completion` per contracts/tasks.md in `backend/src/routers/tasks.py` (depends on T006, T023)
- [X] T025 [US3] Wire the tasks router into the FastAPI app in `backend/src/main.py` (depends on T024)
- [X] T026 [P] [US3] Add `createTask`, `listTasks`, `setTaskCompletion` to `frontend/src/features/tasks/api.ts` (depends on T010)
- [X] T027 [US3] Create `TaskList` (create form with title/due date/optional ticket-or-customer link, checkbox list, "no tasks yet" empty state per FR-010, visual overdue indicator per Edge Cases) in `frontend/src/features/tasks/TaskList.tsx` (depends on T026)
- [X] T028 [US3] Embed `TaskList` into `DashboardPage` in `frontend/src/features/dashboard/DashboardPage.tsx` (depends on T017, T027)

**Checkpoint**: User Stories 1–3 all work independently (quickstart.md Scenario 3).

---

## Phase 6: User Story 4 - Internal Team Collaboration (Priority: P4)

**Goal**: An agent adds internal-only comments to a ticket, visually distinct from the Phase 2
customer-facing history, with plain-text @mentions.

**Independent Test**: Add an internal comment with an @mention, confirm it's attributed/
timestamped and visually separated from ticket history; view a ticket with none, confirm the
empty state.

### Implementation for User Story 4

- [X] T029 [US4] Implement `ticket_comment_service.py` (`add_comment`, `list_comments` chronological — no update/delete method, per FR-013/research.md) in `backend/src/services/ticket_comment_service.py` (depends on T003)
- [X] T030 [US4] Implement `POST /api/tickets/{id}/comments` and `GET /api/tickets/{id}/comments` per contracts/ticket-comments.md in `backend/src/routers/tickets.py` (depends on T007, T029)
- [X] T031 [P] [US4] Add `addTicketComment`/`listTicketComments` to `frontend/src/features/tickets/api.ts` (depends on T020)
- [X] T032 [US4] Create `TicketComments` (list, add form, styling clearly distinct from `TicketHistory`'s customer-facing timeline, empty state per FR-013) in `frontend/src/features/tickets/TicketComments.tsx` (depends on T031)
- [X] T033 [US4] Embed `TicketComments` into `TicketDetailPage` in `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T022, T032)

**Checkpoint**: User Stories 1–4 all work independently (quickstart.md Scenario 4).

---

## Phase 7: User Story 5 - Quick Replies (Priority: P5)

**Goal**: An agent maintains personal quick-reply templates and inserts one into a ticket reply
box in one action.

**Independent Test**: Create a quick reply, confirm it's listed; insert it from a ticket detail
view and confirm the text appears in the reply box; delete it and confirm it's gone; with none
configured, confirm the empty state.

### Implementation for User Story 5

- [X] T034 [US5] Implement `quick_reply_service.py` (`create_quick_reply`, `list_quick_replies` scoped to `owner_id`, `delete_quick_reply` — 404s if not owned by the caller) in `backend/src/services/quick_reply_service.py` (depends on T004)
- [X] T035 [US5] Implement `POST /api/quick-replies`, `GET /api/quick-replies`, `DELETE /api/quick-replies/{id}` per contracts/quick-replies.md in `backend/src/routers/quick_replies.py` (depends on T008, T034)
- [X] T036 [US5] Wire the quick-replies router into the FastAPI app in `backend/src/main.py` (depends on T035)
- [X] T037 [P] [US5] Add `createQuickReply`, `listQuickReplies`, `deleteQuickReply` to `frontend/src/features/quick-replies/api.ts` (depends on T011)
- [X] T038 [US5] Create `QuickReplyAdminPage` (list, add form, delete) in `frontend/src/features/quick-replies/QuickReplyAdminPage.tsx` (depends on T037)
- [X] T039 [US5] Create `QuickReplyPicker` (a control that inserts a selected quick reply's body into a controlled reply textarea; "no quick replies yet" prompt per FR-016) in `frontend/src/features/tickets/QuickReplyPicker.tsx` (depends on T037)
- [X] T040 [US5] Embed `QuickReplyPicker` (as the ticket's reply-box context, alongside `TicketComments`) into `TicketDetailPage`, and wire a `/quick-replies` route plus a navigation link into `frontend/src/features/tickets/TicketDetailPage.tsx` and `frontend/src/app/router.tsx` (depends on T033, T038, T039)

**Checkpoint**: All five user stories are independently functional (quickstart.md Scenario 5).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all five stories

- [X] T041 [P] Document the Phase 3 dashboard/tasks/collaboration/quick-reply capabilities in `README.md`
- [X] T042 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios)
- [X] T043 [P] Verify every new endpoint in `backend/src/routers/dashboard.py`, `tasks.py`, and `quick_replies.py` requires `get_current_user`, and that Task/QuickReply reads/writes are correctly scoped to `owner_id` with no cross-agent leakage (per Constitution VII and research.md)
- [X] T044 [P] Verify every new frontend component uses Tailwind classes and routes all user-visible strings through `t()` — no inline `style={{...}}` or hardcoded English left behind, per the Phase 1/2 corrective

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–7)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP (depends only on Phase 2's `ticket_service`, already built)
- **User Story 2 (P2)**: Independent of US3/US4/US5; only requires `TicketDetailPage` (from Phase 2) to embed into
- **User Story 3 (P3)**: Independent of US2/US4/US5; embeds into `DashboardPage` from US1 but has its own backend/model and is independently testable via its own API
- **User Story 4 (P4)**: Independent of US2/US3/US5; only requires `TicketDetailPage` to embed into
- **User Story 5 (P5)**: Independent of US2/US3/US4; only requires `TicketDetailPage` to embed the picker into

### Parallel Opportunities

- All Foundational tasks marked [P] can run in parallel (T002–T004, T006–T012)
- Once Foundational completes, US2, US3, US4, and US5's backend work can proceed in parallel by
  different developers (each owns its own service/schema/router file), converging only on the
  shared `backend/src/routers/tickets.py` (US2's filter + US4's comments) and
  `frontend/src/features/tickets/TicketDetailPage.tsx` (US2/US4/US5 all embed into it)
- Within each story, schema/API-client tasks marked [P] can run in parallel with each other

---

## Parallel Example: Foundational Phase

```bash
# Launch in parallel once Setup (T001) is done:
Task: "Create Task model in backend/src/models/task.py"
Task: "Create TicketComment model in backend/src/models/ticket_comment.py"
Task: "Create QuickReply model in backend/src/models/quick_reply.py"
Task: "Create frontend/src/features/dashboard/api.ts"
Task: "Create frontend/src/features/tasks/api.ts"
Task: "Create frontend/src/features/quick-replies/api.ts"
Task: "Add dashboard/tasks/ticketComments/quickReplies translation namespaces to both locale files"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (My Tickets Dashboard)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — agents already have one screen to work from

### Incremental Delivery

1. Setup + Foundational → foundation ready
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
- Per the Phase 1/2 corrective findings: reuse `shared/api.ts`, use Tailwind classes and full
  `t()` coverage from the first commit — do not defer these to a later cleanup pass
