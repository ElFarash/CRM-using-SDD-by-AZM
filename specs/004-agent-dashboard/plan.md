# Implementation Plan: Phase 3 — Agent Dashboard

**Branch**: `004-agent-dashboard` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-agent-dashboard/spec.md`

## Summary

Give each agent one working screen: a dashboard showing only their assigned tickets plus
status/priority counts, a customer-info panel embedded in the existing ticket detail view
(reusing Phase 1/2 data), personal `Task` tracking, internal-only `TicketComment` team
collaboration (distinct from Phase 2's customer-facing `TicketEvent` history), and personal
`QuickReply` templates insertable into a ticket reply box. Delivered as new FastAPI routers/
services/models alongside the existing code and new React feature screens under
`frontend/src/features/dashboard/`, `features/tasks/`, and additions to `features/tickets/` — no
changes to the fixed stack, ports, or existing code's shape (Constitution I, V, VIII). Continues
the Phase 1/2 correctives: shared `apiRequest`/`apiDownload` wrapper, `escape_like` reuse,
Tailwind + full i18next coverage from the start.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–2 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, React + Vite + Tailwind + react-i18next, `frontend/src/shared/api.ts`) — no new
primary dependency is required.

**Storage**: PostgreSQL, extending the existing schema with `tasks`, `ticket_comments`, and
`quick_replies` tables. No new columns on existing tables except a `customer_id` query filter
addition to the already-existing `GET /api/tickets` endpoint (no schema change — `Ticket`
already has `customer_id`, it just wasn't exposed as a list filter yet).

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services or volumes added.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (dashboard orientation < 10s, task creation < 30s, internal comment visible to a
colleague within 2s of a reload).

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); layered routers→services→models/schemas structure, feature-folder frontend
organization using Tailwind + full `t()` coverage, no inline styles or hardcoded strings
(Constitution V, per the Phase 1 corrective); reuse `frontend/src/shared/api.ts` for all new API
clients rather than a new wrapper (per the Phase 1 corrective); any new search/filter MUST use
`backend/src/services/search_utils.py`'s `escape_like()` (per the Phase 1 corrective, and the
shared location it was already extracted to during Phase 2); no secrets in code (Constitution
VII); fixed ports unchanged (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as prior phases. Scope is:
one dashboard endpoint/screen, a read-only customer-info panel reusing existing endpoints (plus
one new list filter), Task CRUD (create/list/toggle, no delete), TicketComment (create/list,
no edit/delete), QuickReply (create/list/delete). No team-wide dashboards, no @mention
autocomplete/notifications, no automated task reminders — all explicitly deferred per spec.md
Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack; no new framework/library. | PASS |
| II. POC-First | No configurable dashboard widgets, no notification engine, no shared/team quick-reply visibility layer, no soft-delete — plain create/list(/toggle) operations. | PASS |
| III. Strict Phased Development | This is Phase 3 per PLAN.md; no later-phase work (team dashboards → Reports & Management, notifications/reminders → SLA & Automation) pulled forward. | PASS |
| IV. Department/Branch First-Class | `Task` is a personal, agent-owned entity referencing Ticket/Customer/User (all already department/branch-scoped where relevant) — it does not itself need a direct department/branch reference, since it's not an organizational record in the sense Tickets/Customers are; `TicketComment`/`QuickReply` inherit scope from their parent Ticket / owning User. | PASS |
| V. Layered Code Organization | Backend: `routers/dashboard.py`, `routers/tasks.py`, `routers/quick_replies.py` → `services/*` → `models/*` + `schemas/*`. Frontend: new `features/dashboard/`, `features/tasks/` folders plus additions to `features/tickets/` and `features/customers/`, all Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | New tables ship via a new Alembic migration; no channel adapters in this phase (N/A). | PASS |
| VII. Security Baseline | Every new endpoint gated by the existing `get_current_user` dependency; task/quick-reply ownership enforced server-side (an agent only ever sees/mutates their own); no secrets introduced; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes required; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/004-agent-dashboard/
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
│   │   ├── task.py                  # NEW
│   │   ├── ticket_comment.py        # NEW
│   │   └── quick_reply.py           # NEW
│   ├── schemas/
│   │   ├── dashboard.py             # NEW
│   │   ├── task.py                  # NEW
│   │   └── quick_reply.py           # NEW — ticket comment schemas live in schemas/ticket.py (extends existing file)
│   ├── routers/
│   │   ├── dashboard.py             # NEW — GET /api/dashboard
│   │   ├── tasks.py                 # NEW
│   │   └── quick_replies.py         # NEW
│   ├── services/
│   │   ├── dashboard_service.py         # NEW — assembles ticket list + counts for the current agent
│   │   ├── task_service.py              # NEW
│   │   ├── ticket_comment_service.py    # NEW
│   │   └── quick_reply_service.py       # NEW
│   ├── routers/tickets.py           # MODIFIED — add customer_id filter to GET /api/tickets; add ticket-comments sub-routes
│   └── main.py                      # MODIFIED — register dashboard/tasks/quick_replies routers
├── alembic/versions/
│   └── 0004_agent_dashboard.py      # NEW
└── tests/                           # contract/integration tests for new endpoints

frontend/
├── src/
│   ├── features/
│   │   ├── dashboard/                # NEW
│   │   │   ├── api.ts
│   │   │   └── DashboardPage.tsx
│   │   ├── tasks/                    # NEW
│   │   │   ├── api.ts
│   │   │   └── TaskList.tsx          # embedded on DashboardPage and reusable elsewhere
│   │   ├── tickets/
│   │   │   ├── api.ts                       # MODIFIED — add comment/quick-reply-adjacent calls
│   │   │   ├── CustomerInfoPanel.tsx        # NEW — embedded in TicketDetailPage
│   │   │   ├── TicketComments.tsx           # NEW — internal collaboration
│   │   │   └── QuickReplyPicker.tsx         # NEW — insertion UI, reads features/quick-replies/api.ts
│   │   └── quick-replies/            # NEW
│   │       ├── api.ts
│   │       └── QuickReplyAdminPage.tsx
│   ├── locales/{en,ar}/translation.json    # MODIFIED — add dashboard/tasks/quickReplies/ticketComments keys
│   └── app/router.tsx                      # MODIFIED — add /dashboard, /quick-replies routes; LandingPage links to dashboard
```

**Structure Decision**: Extends the existing web-application structure (`backend/` +
`frontend/`) with `dashboard`, `tasks`, and `quick-replies` vertical slices, plus additive pieces
inside the existing `tickets`/`customers` features (customer panel, internal comments, quick-
reply picker), following the same routers→services→models/schemas layering and feature-folder
convention (Constitution V). No new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
