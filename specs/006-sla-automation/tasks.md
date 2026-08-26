---
description: "Task list template for feature implementation"
---

# Tasks: Phase 5 — SLA & Automation

**Input**: Design documents from `/specs/006-sla-automation/`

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

- [X] T001 Create the `frontend/src/features/sla-policies/` and `frontend/src/features/notifications/` directories

**Checkpoint**: No new backend dependencies or Docker Compose service/port changes needed (plan.md).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models, migration, and SLA-calculation logic every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create `SlaPolicy` SQLAlchemy model (per data-model.md) in `backend/src/models/sla_policy.py`
- [X] T003 [P] Create `Notification` SQLAlchemy model in `backend/src/models/notification.py`
- [X] T004 Add `response_due_at`/`resolution_due_at` columns to the `Ticket` model in `backend/src/models/ticket.py`
- [X] T005 Add `last_round_robin_user_id` column to the `Department` model in `backend/src/models/department.py`
- [X] T006 Generate the Alembic migration `0006_sla_automation` (creates `sla_policies`/`notifications` tables with the `(priority_id, category_id)` unique constraint on `sla_policies`, alters `tickets`/`departments` with the new columns, seeds a default per-priority policy set), and register `sla_policy`/`notification` in `backend/alembic/env.py`'s model-import list, in `backend/alembic/versions/`
- [X] T007 [P] Create `SlaPolicyCreate`/`SlaPolicyOut` schemas per contracts/sla-policies.md in `backend/src/schemas/sla_policy.py`
- [X] T008 [P] Create `NotificationOut`/`NotificationReadUpdate` schemas per contracts/notifications.md in `backend/src/schemas/notification.py`
- [X] T009 Implement `sla_service.py` — `get_matching_policy(session, priority_id, category_id)` (exact match → priority-only match → hardcoded fallback, per research.md) and `calculate_due_times(created_at, policy)` — in `backend/src/services/sla_service.py` (depends on T002)
- [X] T010 [P] Create `frontend/src/features/sla-policies/api.ts` and `frontend/src/features/notifications/api.ts`, both importing `apiRequest` from `frontend/src/shared/api.ts` (depends on T001)
- [X] T011 [P] Add `slaPolicies` and `notifications` translation namespaces to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, SLA calculation logic, and scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - SLA Targets on Tickets (Priority: P1) 🎯 MVP

**Goal**: Every ticket gets response/resolution due times from a matching (or default) SLA
policy at creation, recalculated on priority change; admins can view/add policies.

**Independent Test**: Create tickets with different category/priority combinations and confirm
correct due times; change a ticket's priority and confirm recalculation; view the policy list.

### Implementation for User Story 1

- [X] T012 [US1] Wire `ticket_service.create_ticket` to call `sla_service.get_matching_policy`/`calculate_due_times` and set `response_due_at`/`resolution_due_at` on the new ticket (FR-002, FR-004) in `backend/src/services/ticket_service.py` (depends on T009)
- [X] T013 [US1] Add `ticket_service.change_priority` (updates `priority_id`, recalculates due times via `sla_service`, records a `TicketEvent`) and implement `PATCH /api/tickets/{id}/priority` per contracts/ticket-sla-fields.md (FR-003) in `backend/src/services/ticket_service.py` and `backend/src/routers/tickets.py` (depends on T012)
- [X] T014 [US1] Implement `GET /api/sla-policies` and `POST /api/sla-policies` per contracts/sla-policies.md in `backend/src/routers/sla_policies.py`, backed by a small `sla_service.list_policies`/`create_policy` (depends on T007, T009)
- [X] T015 [US1] Wire the SLA policies router into the FastAPI app in `backend/src/main.py` (depends on T014)
- [X] T016 [P] [US1] Add `listSlaPolicies`/`createSlaPolicy` to `frontend/src/features/sla-policies/api.ts` and create `SlaPolicyAdminPage` (list + add form) in `frontend/src/features/sla-policies/SlaPolicyAdminPage.tsx` (depends on T010)
- [X] T017 [US1] Wire a `/sla-policies` route into `frontend/src/app/router.tsx`, and show `response_due_at`/`resolution_due_at` on `frontend/src/features/tickets/TicketDetailPage.tsx` (depends on T016)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Automatic Round-Robin Assignment (Priority: P2)

**Goal**: Unassigned new tickets are auto-assigned to the next active agent in their
department's rotation; manual assignments are respected; empty departments leave tickets
unassigned cleanly.

**Independent Test**: Create several tickets for one department without manual assignment and
confirm even rotation; create one with a manual assignee and confirm it's kept; deactivate all
agents in a department and confirm the next ticket stays unassigned without erroring.

### Implementation for User Story 2

- [X] T018 [US2] Implement `assignment_service.py` — `pick_next_agent(session, department_id)` (loads active users for the department ordered by `id`, finds the position after `Department.last_round_robin_user_id`, wraps as needed, updates the cursor; returns `None` if no active agents, per FR-009/research.md) in `backend/src/services/assignment_service.py` (depends on T005)
- [X] T019 [US2] Wire `ticket_service.create_ticket` to call `assignment_service.pick_next_agent` and set `assignee_id` only when no manual assignee was supplied and the ticket has a `department_id` (FR-006, FR-007, spec.md Assumptions) in `backend/src/services/ticket_service.py` (depends on T018)
- [X] T020 [US2] Ensure ticket creation still succeeds and clearly reflects "unassigned" (not an error) when `assignment_service.pick_next_agent` returns `None` (FR-009) in `backend/src/services/ticket_service.py` (depends on T019)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - In-App Notifications (Priority: P3)

**Goal**: Agents get an in-app notification on assignment, can view/mark-read their
notifications, and see a clear empty state with none.

**Independent Test**: Assign a ticket and confirm the agent gets a notification; mark it read;
confirm empty state for a fresh agent.

### Implementation for User Story 3

- [X] T021 [US3] Implement `notification_service.py` — `create(session, recipient_id, type, message, ticket_id)`, `list_for_user(session, user_id, unread_only)`, `mark_read(session, notification_id, user_id, is_read)` (404s if not owned by the caller) in `backend/src/services/notification_service.py` (depends on T003, T008)
- [X] T022 [US3] Call `notification_service.create` with `type="assignment"` from both the manual assignment path (`ticket_service.assign_ticket`, Phase 2) and the auto-assignment path (`assignment_service.pick_next_agent`'s caller, US2) whenever an assignee is set (FR-010) in `backend/src/services/ticket_service.py`
- [X] T023 [US3] Implement `GET /api/notifications` and `PATCH /api/notifications/{id}/read` per contracts/notifications.md, both scoped to the signed-in agent, in `backend/src/routers/notifications.py` (depends on T021)
- [X] T024 [US3] Wire the notifications router into the FastAPI app in `backend/src/main.py` (depends on T023)
- [X] T025 [P] [US3] Add `listNotifications`/`markNotificationRead` to `frontend/src/features/notifications/api.ts` (depends on T010)
- [X] T026 [US3] Create `NotificationBell` (unread count, dropdown list, mark-read action, empty state per FR-013) in `frontend/src/features/notifications/NotificationBell.tsx` (depends on T025)
- [X] T027 [US3] Embed `NotificationBell` in the authenticated app shell, near `LanguageSwitcher`, visible on every protected page (research.md) in `frontend/src/app/App.tsx` or `frontend/src/app/LandingPage.tsx`/shared layout (depends on T026)

**Checkpoint**: User Stories 1–3 all work independently (quickstart.md Scenario 3).

---

## Phase 6: User Story 4 - Scheduled Escalation for Overdue Tickets (Priority: P4)

**Goal**: A recurring background check flags overdue, non-resolved/closed tickets as escalated,
records history, and notifies — without double-processing on later runs.

**Independent Test**: Create a ticket whose SLA target has already passed, trigger/await the
check, confirm escalation + history entry + notification; confirm a second run doesn't
re-escalate or re-notify; confirm a Resolved ticket is skipped even if overdue.

### Implementation for User Story 4

- [X] T028 [US4] Implement `escalation_service.py`'s `run_check(session)` — queries tickets where `is_escalated = false`, status not in (`resolved`, `closed`), and `now > response_due_at` (while still `open`) or `now > resolution_due_at`; for each, sets `is_escalated = true`, records a `TicketEvent` (reusing `ticket_event_service.record_event`), and calls `notification_service.create` with `type="escalation"` for the assignee or, if unassigned, every active user (FR-014, FR-015, FR-016, FR-017) in `backend/src/services/escalation_service.py` (depends on T009, T021, and Phase 2's `ticket_event_service`)
- [X] T029 [US4] Start a second background asyncio task running `escalation_service.run_check` every 5 minutes in the FastAPI `lifespan`, alongside Phase 4's email poll task, with clean cancellation on shutdown, in `backend/src/main.py` (depends on T028)
- [X] T030 [US4] Verify the `is_escalated = false` filter in T028's query is sufficient idempotency (no separate "already processed" tracking needed, per research.md) — add a code comment documenting this invariant in `backend/src/services/escalation_service.py`

**Checkpoint**: User Stories 1–4 all work independently (quickstart.md Scenario 4).

---

## Phase 7: User Story 5 - Email Notification for SLA Breach and Assignment (Priority: P5)

**Goal**: Assignment and SLA-breach/escalation notifications also send a real email, without
ever suppressing the in-app notification if the email fails.

**Independent Test**: Trigger an assignment or escalation, confirm both an in-app notification
and a real email arrive; break SMTP config and confirm the in-app notification still appears.

### Implementation for User Story 5

- [X] T031 [US5] Factor a plain `email_service.send_plain_email(to, subject, body)` helper out of Phase 4's `EmailAdapter.send` (same `aiosmtplib` call, no `ChannelMessage`/adapter-registry involvement, per research.md) in `backend/src/services/email_service.py`
- [X] T032 [US5] Update `notification_service.create` to, after successfully creating the `Notification` row, attempt `email_service.send_plain_email` to the recipient's address, catching and logging any failure without raising (FR-018, FR-019) in `backend/src/services/notification_service.py` (depends on T021, T031)

**Checkpoint**: All five user stories are independently functional (quickstart.md Scenario 5).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all five stories

- [X] T033 [P] Document the Phase 5 SLA/automation/notification capabilities in `README.md`
- [X] T034 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios)
- [X] T035 [P] Verify `backend/src/routers/notifications.py`'s endpoints are correctly scoped server-side to the signed-in agent (no cross-agent notification read/write), per Constitution VII
- [X] T036 [P] Verify every new frontend component uses Tailwind classes and routes all user-visible strings through `t()`, per the established Phase 1–4 corrective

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
- **User Story 2 (P2)**: Independent of US3/US4/US5; only touches `ticket_service.create_ticket` (already modified by US1, but a different code path within it)
- **User Story 3 (P3)**: Its notification-on-manual-assignment half is independent; its notification-on-auto-assignment half (T022) depends on US2 existing
- **User Story 4 (P4)**: Depends on US1's SLA due-time fields to know what "overdue" means, and US3's `notification_service` to notify — sequenced last among the automation stories for this reason, though its own escalation/idempotency logic is self-contained
- **User Story 5 (P5)**: Depends on US3's `notification_service.create` existing as the integration point; independent of US2/US4 otherwise

### Parallel Opportunities

- Foundational tasks marked [P] can run in parallel (T002–T003, T007–T008, T010–T011)
- US1 and US2 can be built in parallel once Foundational lands (both touch
  `ticket_service.create_ticket`, but at different points in the function — coordinate on that
  one file, or sequence T012 before T019)
- US4's escalation task and US5's email helper can be built in parallel once US3's
  `notification_service` exists

---

## Parallel Example: Foundational Phase

```bash
# Launch in parallel once Setup (T001) is done:
Task: "Create SlaPolicy model in backend/src/models/sla_policy.py"
Task: "Create Notification model in backend/src/models/notification.py"
Task: "Create SlaPolicyCreate/SlaPolicyOut schemas in backend/src/schemas/sla_policy.py"
Task: "Create NotificationOut/NotificationReadUpdate schemas in backend/src/schemas/notification.py"
Task: "Create frontend/src/features/sla-policies/api.ts and frontend/src/features/notifications/api.ts"
Task: "Add slaPolicies/notifications translation namespaces to both locale files"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (SLA Targets on Tickets)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — every ticket now has a visible, correctly-calculated SLA target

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
- Per the Phase 1–4 correctives: reuse `shared/api.ts`, use Tailwind classes and full `t()`
  coverage from the first commit, keep the escalation check as an async background task (never
  a blocking loop) consistent with Constitution I
