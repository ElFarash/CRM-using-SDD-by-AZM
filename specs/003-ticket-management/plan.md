# Implementation Plan: Phase 2 — Ticket Management

**Branch**: `003-ticket-management` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-ticket-management/spec.md`

## Summary

Add the core ticketing loop on top of Phases 0–1: agents can create, list, and view `Ticket`
records linked to a `Customer` (and optionally Department/Branch), assign/reassign a ticket to
an active user, move it through a fixed status workflow (Open → In Progress → Resolved → Closed,
with an explicit reopen path) plus an independent escalation flag, and view an append-only
`TicketEvent` history timeline. Seeded `TicketCategory`/`TicketPriority` lookup tables exist from
the start; a minimal admin CRUD UI for managing them is the lowest-priority story. Delivered as
new FastAPI routers/services/models alongside the existing auth/org/customers code and new React
feature screens under `frontend/src/features/tickets/` — no changes to the fixed stack, ports,
or existing code's shape (Constitution I, V, VIII). Kept to the thinnest working slice per
Constitution II: no SLA timers, no automation, no role-based visibility restriction.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0/1 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, React + Vite + React Query... — note React Query is declared in the constitution but
not yet actually wired into any existing screen; this phase continues the established
`fetch`-based pattern from `shared/api.ts` rather than introducing React Query mid-phase, since
that would be a cross-cutting change outside this phase's scope) plus Tailwind CSS and
react-i18next — no new primary dependency is required.

**Storage**: PostgreSQL, extending the existing schema with `tickets`, `ticket_categories`,
`ticket_priorities`, and `ticket_events` tables.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged from Phases 0–1.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services or volumes added.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (ticket creation < 1 min, finding/opening a ticket < 15s).

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); Ticket references Department/Branch as first-class entities (Constitution
IV); layered routers→services→models/schemas structure, feature-folder frontend organization
using Tailwind utility classes and full i18next coverage — not inline styles or hardcoded
strings, per the corrective findings from the Phase 1 code review (Constitution V); no secrets
in code (Constitution VII); fixed ports unchanged (Constitution VIII). All new search/filter
queries MUST escape `ILIKE` wildcards using the same `_escape_like` pattern established in
`backend/src/services/customer_service.py`, and any user-supplied identifier used for file/text
matching MUST NOT be trusted as literal without escaping — a second corrective learned from the
Phase 1 review. All new frontend API calls MUST go through the shared `frontend/src/shared/api.ts`
wrapper, not a new per-feature reimplementation — a third corrective from that review.

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as prior phases. Scope is
ticket CRUD (create/list/view, no delete), assignment, status workflow + escalation flag, an
append-only event/history log, and minimal category/priority admin CRUD — no SLA timers, no
automation, no role-based visibility restriction (all deferred to later phases per spec.md
Assumptions).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack; no new framework/library. | PASS |
| II. POC-First | No SLA/automation engine, no role-based permission system, no soft-delete, no configurable workflow engine — status transitions are a small fixed set validated in one service function. | PASS |
| III. Strict Phased Development | This is Phase 2 per PLAN.md; no later-phase work (SLA timers, automation, RBAC, dashboards) pulled forward. | PASS |
| IV. Department/Branch First-Class | `Ticket` carries optional `department_id`/`branch_id` FKs, consistent with the `User` (Phase 0) and `Customer` (Phase 1) pattern. | PASS |
| V. Layered Code Organization | Backend: `routers/tickets.py` → `services/ticket_service.py` (+ `ticket_event_service.py`, `ticket_lookup_service.py`) → `models/ticket*.py` + `schemas/ticket.py`. Frontend: new `features/tickets/` folder using Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | New tables ship via a new Alembic migration; no channel adapters in this phase (N/A). | PASS |
| VII. Security Baseline | Every new endpoint gated by the existing `get_current_user` dependency; assignment rejects inactive users; no secrets introduced; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes required; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/003-ticket-management/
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
│   │   ├── ticket.py                # NEW
│   │   ├── ticket_category.py       # NEW
│   │   ├── ticket_priority.py       # NEW
│   │   └── ticket_event.py          # NEW
│   ├── schemas/
│   │   └── ticket.py                # NEW
│   ├── routers/
│   │   ├── tickets.py                # NEW
│   │   └── users.py                  # NEW — GET /api/users, needed for the assignment dropdown (contracts/users.md)
│   ├── services/
│   │   ├── ticket_service.py            # NEW — create/list/get, status transitions, assignment
│   │   ├── ticket_event_service.py      # NEW — append-only history writes/reads
│   │   └── ticket_lookup_service.py     # NEW — category/priority CRUD + in-use guard
│   └── main.py                      # MODIFIED — register tickets + users routers
├── alembic/versions/
│   └── 0003_ticket_management.py    # NEW
└── tests/                           # contract/integration tests for new endpoints

frontend/
├── src/
│   ├── features/
│   │   └── tickets/                 # NEW
│   │       ├── api.ts                       # uses shared/api.ts, per Phase 1 correction
│   │       ├── TicketListPage.tsx
│   │       ├── TicketCreatePage.tsx
│   │       ├── TicketDetailPage.tsx         # hosts status/assignment controls + history tab
│   │       ├── TicketStatusControl.tsx
│   │       ├── TicketAssignmentControl.tsx
│   │       ├── TicketHistory.tsx
│   │       └── TicketLookupAdminPage.tsx    # category/priority admin CRUD (US5)
│   ├── locales/{en,ar}/translation.json    # MODIFIED — add tickets.* keys (all strings via t())
│   └── app/router.tsx                      # MODIFIED — add /tickets routes
```

**Structure Decision**: Extends the existing web-application structure (`backend/` + `frontend/`)
with a `tickets` vertical slice following the same routers→services→models/schemas layering and
feature-folder convention (Constitution V). No new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
