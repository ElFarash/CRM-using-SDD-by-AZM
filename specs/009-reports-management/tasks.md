---
description: "Task list template for feature implementation"
---

# Tasks: Phase 8 — Reports & Management

**Input**: Design documents from `/specs/009-reports-management/`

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

**Purpose**: Add the one new frontend dependency this phase needs

- [X] T001 Add `recharts` to `frontend/package.json` dependencies (per plan.md — explicitly named by PLAN.md's Phase 8 description)

**Checkpoint**: No new backend dependencies, no schema changes, no Docker Compose service/port
changes needed (plan.md).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared SQL derivation helpers, base schemas, router/service scaffolding, and
frontend scaffolding every report depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 Create `backend/src/services/reports_service.py` with two shared internal helpers per data-model.md/research.md: `_left_open_at_subquery()` (DISTINCT ON ticket_id, earliest `status_changed` event whose `description` ends `'to in_progress.'`) and `_resolved_or_closed_at_subquery()` (DISTINCT ON ticket_id, latest `status_changed` event whose `description` ends `'to resolved.'` or `'to closed.'`), both as reusable SQLAlchemy `text()`-based subqueries plus a `_parse_period(from_, to_)` helper enforcing FR-008 (raises on `from_ > to_`)
- [X] T003 [P] Create `backend/src/schemas/reports.py` with a shared `PeriodOut` schema and empty placeholder response schemas for all four reports (filled in per-story below) per contracts/reports.md
- [X] T004 Create `backend/src/routers/reports.py` with the shared `from`/`to` query-param parsing (calling `_parse_period`, translating its error to a 422 per contracts/reports.md) and an (initially route-less) `router = APIRouter(prefix="/api/reports")`, and register it in `backend/src/main.py`
- [X] T005 [P] Create `frontend/src/features/reports/api.ts` importing `apiRequest` from `frontend/src/shared/api.ts` with the report TypeScript interfaces mirroring contracts/reports.md
- [X] T006 [P] Create `frontend/src/features/reports/DateRangePicker.tsx` — a shared period selector (presets: last 7 days, last 30 days (default), last 90 days; plus a custom from/to range with client-side validation rejecting `from > to` per FR-008), reusable by every report page and the dashboard
- [X] T007 [P] Add a `reports` translation namespace (per-report titles/labels/empty-state/error keys, date-range picker labels) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — shared timestamp-derivation SQL, base schemas, router/service
scaffolding, and frontend scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - View Ticket Volume Report (Priority: P1) 🎯 MVP

**Goal**: A manager can see ticket counts by status, category, and priority for a selected time
period.

**Independent Test**: Open the ticket volume report, select a time period, and confirm the
counts by status/category/priority match the tickets that actually exist in that period;
confirm an empty period shows a clear empty state.

### Implementation for User Story 1

- [X] T008 [US1] Implement `ticket_volume(session, from_, to_)` in `backend/src/services/reports_service.py` — counts `Ticket` rows by `status`, `category_id` (joined to `TicketCategory.name`), and `priority_id` (joined to `TicketPriority.name`) filtered by `created_at` within `[from_, to_]`, per data-model.md's Ticket Volume Report shape
- [X] T009 [US1] Fill in `TicketVolumeReportOut` in `backend/src/schemas/reports.py` and implement `GET /api/reports/ticket-volume` in `backend/src/routers/reports.py`, behind `get_current_user` (depends on T004, T008)
- [X] T010 [US1] Create `frontend/src/features/reports/TicketVolumeReportPage.tsx` — uses `DateRangePicker`, renders a totals summary, a status breakdown (table + bar chart via Recharts), a category breakdown, and a priority breakdown, with an explicit empty state for a zero-total period (depends on T001, T005, T006, T009)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable
independently.

---

## Phase 4: User Story 2 - View SLA Performance Report (Priority: P1)

**Goal**: A manager can see response/resolution SLA met-vs-breached percentages and average
times for a selected time period.

**Independent Test**: Open the SLA performance report and confirm the met/breached percentages
and average times match what can be manually verified from a small set of tickets with known
due times and completion/status-change timestamps; confirm a still-open, not-yet-due ticket is
excluded from the percentage.

### Implementation for User Story 2

- [X] T011 [US2] Implement `sla_performance(session, from_, to_)` in `backend/src/services/reports_service.py` — using the T002 subqueries, classifies each ticket created in `[from_, to_]` as met/breached/undetermined for response and resolution per data-model.md's SLA state rules, and computes `met_pct`/`avg_minutes` (both `null` when `met + breached == 0`, per FR-007)
- [X] T012 [US2] Fill in `SlaPerformanceReportOut` in `backend/src/schemas/reports.py` and implement `GET /api/reports/sla-performance` in `backend/src/routers/reports.py`, behind `get_current_user` (depends on T004, T011)
- [X] T013 [US2] Create `frontend/src/features/reports/SlaPerformanceReportPage.tsx` — uses `DateRangePicker`, renders response and resolution met/breached percentages (pie or bar chart via Recharts) and average times, with `null` averages/percentages rendered as an explicit "not enough data" state rather than `0%`/`0 min` (depends on T001, T005, T006, T012)

**Checkpoint**: User Stories 1 AND 2 both work independently.

---

## Phase 5: User Story 3 - View Agent Performance Report (Priority: P2)

**Goal**: A manager can see, per agent, tickets closed, average handle time, and SLA compliance
for a selected time period.

**Independent Test**: Open the agent performance report and confirm, for one agent with a known
set of closed tickets, the tickets-closed count, average handle time, and SLA compliance
percentage match what can be manually derived from that agent's ticket history; confirm an
agent with zero closed tickets still appears with zero/null values.

### Implementation for User Story 3

- [X] T014 [US3] Implement `agent_performance(session, from_, to_)` in `backend/src/services/reports_service.py` — one row per `User` with at least one currently-assigned `Ticket` (including inactive users, per Edge Cases), computing `tickets_closed` (closed in period), `avg_handle_time_minutes` (`resolved_or_closed_at - created_at`, per research.md's creation-to-closure decision), and `sla_compliance_pct` (resolution met/breached scoped to that agent's tickets), with `null` averages for agents with zero closed tickets in the period
- [X] T015 [US3] Fill in `AgentPerformanceReportOut` in `backend/src/schemas/reports.py` and implement `GET /api/reports/agent-performance` in `backend/src/routers/reports.py`, behind `get_current_user` (depends on T004, T014)
- [X] T016 [US3] Create `frontend/src/features/reports/AgentPerformanceReportPage.tsx` — uses `DateRangePicker`, renders a per-agent table (tickets closed, avg handle time, SLA compliance) plus a bar chart via Recharts ranking agents by tickets closed, with zero/null values shown explicitly rather than blank (depends on T001, T005, T006, T015)

**Checkpoint**: User Stories 1, 2, AND 3 all work independently.

---

## Phase 6: User Story 4 - View CSAT Report (Priority: P2)

**Goal**: A manager can see the overall average CSAT rating, total ratings, and a
period-by-period trend.

**Independent Test**: Open the CSAT report and confirm the average rating and ratings count
match the actual submitted ratings, and the trend view groups ratings by week correctly;
confirm a period with no ratings shows an explicit empty state, not a misleading zero average.

### Implementation for User Story 4

- [X] T017 [US4] Implement `csat_report(session, from_, to_)` in `backend/src/services/reports_service.py` — filters `Ticket` by `csat_submitted_at` within `[from_, to_]`, computes overall `average_rating`/`total_ratings` (`null`/`0` when none, per FR-007), and a weekly `trend` via `date_trunc('week', csat_submitted_at)` per data-model.md
- [X] T018 [US4] Fill in `CsatReportOut` in `backend/src/schemas/reports.py` and implement `GET /api/reports/csat` in `backend/src/routers/reports.py`, behind `get_current_user` (depends on T004, T017)
- [X] T019 [US4] Create `frontend/src/features/reports/CsatReportPage.tsx` — uses `DateRangePicker`, renders overall average + total ratings and a trend line chart via Recharts, with an explicit "no ratings yet" empty state (depends on T001, T005, T006, T018)

**Checkpoint**: User Stories 1–4 all work independently.

---

## Phase 7: User Story 5 - Consolidated Management Dashboard (Priority: P1)

**Goal**: A manager sees ticket volume, SLA performance, agent performance, and CSAT together
on one page with a shared time-period selector.

**Independent Test**: Open the management dashboard and confirm all four report sections render
correctly with data consistent with each report's own standalone view, that changing the shared
date-period selector updates all four sections together, and that one section having no data
doesn't block the others from rendering.

### Implementation for User Story 5

- [X] T020 [US5] Create `frontend/src/features/reports/ManagementDashboardPage.tsx` — one shared `DateRangePicker`, calling all four `frontend/src/features/reports/api.ts` functions in parallel (`Promise.all`) with the same period, rendering four summary sections (reusing the per-report chart/table components from T010/T013/T016/T019 where practical), each section independently showing its own empty state per FR-007 (depends on T010, T013, T016, T019)
- [X] T021 [US5] Add `/reports/dashboard`, `/reports/ticket-volume`, `/reports/sla-performance`, `/reports/agent-performance`, `/reports/csat` routes (inside the existing staff `ProtectedRoute` area) in `frontend/src/app/router.tsx`, and a nav entry to `/reports/dashboard` in `frontend/src/app/LandingPage.tsx`

**Checkpoint**: All five user stories are independently functional — the full Phase 8 happy
path from spec.md works end-to-end.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final verification and documentation, spanning all user stories

- [X] T022 [P] Update `README.md` with a Phase 8 paragraph describing the four reports and the consolidated dashboard, and the `/reports/dashboard` entry point
- [X] T023 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios), fixing any issues found
- [X] T024 Mark all tasks in this file `[X]` once verified

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion — no dependency on other stories
- **User Story 2 (Phase 4)**: Depends on Foundational completion — no dependency on other stories
- **User Story 3 (Phase 5)**: Depends on Foundational completion — no dependency on other stories
- **User Story 4 (Phase 6)**: Depends on Foundational completion — no dependency on other stories
- **User Story 5 (Phase 7)**: Depends on Foundational completion AND on US1–US4's page components existing to compose — the only story with a real functional dependency on other stories
- **Polish (Phase 8)**: Depends on all five user stories being complete

### Parallel Opportunities

- T003, T005, T006, T007 in parallel (different files) once T002/T004 land
- US1–US4 (Phases 3–6) can be built in parallel by different contributors once Foundational is
  done — each is backend-service + endpoint + one standalone page, touching no shared files
  with the others
- Within each user story, the service function (e.g., T008) must land before its endpoint
  (T009), which must land before its page (T010) — sequential within a story, but stories
  themselves don't block each other

---

## Parallel Example: Foundational Phase

```bash
# Launch independent Foundational tasks together (after T002/T004):
Task: "Create backend/src/schemas/reports.py"
Task: "Create frontend/src/features/reports/api.ts"
Task: "Create frontend/src/features/reports/DateRangePicker.tsx"
Task: "Add reports translation namespace to en/ar translation.json"
```

## Parallel Example: User Stories 1–4

```bash
# Once Foundational is complete, these four stories can proceed independently:
Task: "Implement ticket_volume + GET /api/reports/ticket-volume + TicketVolumeReportPage"
Task: "Implement sla_performance + GET /api/reports/sla-performance + SlaPerformanceReportPage"
Task: "Implement agent_performance + GET /api/reports/agent-performance + AgentPerformanceReportPage"
Task: "Implement csat_report + GET /api/reports/csat + CsatReportPage"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test the ticket volume report independently
5. Deploy/demo if ready — a manager can already answer "how much work came in" without the
   other three reports or the dashboard existing yet

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 (consolidated dashboard, composing 1–4) → Test independently → Deploy/Demo
7. Each story adds value without breaking previous stories

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No test tasks generated (not requested in spec.md); quickstart.md (T023) is the validation
  gate before this phase is considered done, per Constitution VIII
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
