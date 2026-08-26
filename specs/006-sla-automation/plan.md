# Implementation Plan: Phase 5 — SLA & Automation

**Branch**: `006-sla-automation` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-sla-automation/spec.md`

## Summary

Give tickets targets, route them automatically, and notify agents when things slip. An
admin-managed `SlaPolicy` table (priority-keyed, optionally narrowed by category, with a
hardcoded fallback) drives response/resolution due timestamps calculated on `Ticket` at creation
and recalculated on priority change. New tickets without a manual assignee are auto-assigned via
per-department round-robin (reusing `User.department_id` from Phase 0). A new `Notification`
table backs in-app alerts for assignment and SLA breach; a background scheduled check (same
in-process-asyncio-task pattern as Phase 4's email poller — no new service) flags overdue tickets
escalated, records the change in Phase 2's existing `TicketEvent` history, and notifies. Email
notifications reuse Phase 4's SMTP send capability directly (not the ticket-reply channel
adapter, since notifications aren't part of a ticket's channel thread). No changes to the fixed
stack, ports, or `docker-compose.yml` topology (Constitution I, VIII).

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–4 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, React + Vite + Tailwind + react-i18next, `frontend/src/shared/api.ts`,
Phase 4's `aiosmtplib`-based email send) — no new primary dependency is required.

**Storage**: PostgreSQL, extending the schema with `sla_policies` and `notifications` tables,
plus new columns on the existing `tickets` table (`response_due_at`, `resolution_due_at`) and
`departments` table (`last_round_robin_user_id`, tracking rotation state per department).

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes. The escalation check runs as a
second background asyncio task inside the existing `backend` service `lifespan`, alongside
Phase 4's email poll task.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (notification visible within 1 minute of assignment; escalation within one scheduled-
check cycle — sets the check interval to 5 minutes).

**Constraints**: Async-only FastAPI routes and background tasks (Constitution I); all schema
changes via Alembic (Constitution VI); layered routers→services→models/schemas structure,
Tailwind + full i18next coverage on new UI (Constitution V, per the established correctives);
every new endpoint requires `get_current_user` — this phase introduces no new unauthenticated
surface, unlike Phase 4 (Constitution VII); no changes to `docker-compose.yml` service topology
or fixed ports (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as prior phases. Scope is:
SLA policy admin list (view + add, no visual rule builder per spec.md Assumptions), due-time
calculation on create/priority-change, per-department round-robin auto-assignment, in-app
notifications (create/list/mark-read), scheduled escalation check, and email notifications
reusing Phase 4's send capability. No role-based supervisor routing, no configurable schedule UI
— all deferred per spec.md Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack; no new framework/library — the escalation task reuses the exact async background-task pattern already established for Phase 4's email poller. | PASS |
| II. POC-First | No visual SLA rule builder, no skill-based/weighted routing, no configurable schedule UI, no notification-preferences system — one policy table, one round-robin cursor per department, one fixed-interval check. | PASS |
| III. Strict Phased Development | This is Phase 5 per PLAN.md; no later-phase work (RBAC/supervisor roles, reporting dashboards) pulled forward — both explicitly deferred per spec.md Assumptions. | PASS |
| IV. Department/Branch First-Class | Round-robin assignment is keyed on the existing `Ticket.department_id`/`User.department_id` (Phase 0/2) — no new department/branch modeling needed; `SlaPolicy` and `Notification` don't need their own department/branch reference since they scope through `Ticket`/`User`. | PASS |
| V. Layered Code Organization | Backend: `routers/sla_policies.py`, `routers/notifications.py` → `services/sla_service.py`, `services/assignment_service.py`, `services/notification_service.py`, `services/escalation_service.py` → `models/sla_policy.py`, `models/notification.py` + `schemas/*`. Frontend: `features/sla-policies/`, `features/notifications/`, all Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | All new tables/columns ship via one new Alembic migration; email notification reuses Phase 4's existing `aiosmtplib` send path directly rather than duplicating SMTP logic (no new adapter needed — notifications aren't a "channel" in the Phase 4 sense, they don't get replies). | PASS |
| VII. Security Baseline | Every new endpoint gated by `get_current_user`; notification list/read-state scoped server-side to the requesting agent (no cross-agent notification leakage); no secrets introduced; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes/port changes; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/006-sla-automation/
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
│   │   ├── sla_policy.py            # NEW
│   │   └── notification.py          # NEW
│   ├── schemas/
│   │   ├── sla_policy.py            # NEW
│   │   └── notification.py          # NEW
│   ├── routers/
│   │   ├── sla_policies.py          # NEW
│   │   └── notifications.py         # NEW
│   ├── services/
│   │   ├── sla_service.py               # NEW — policy lookup + due-time calculation
│   │   ├── assignment_service.py        # NEW — round-robin selection per department
│   │   ├── notification_service.py      # NEW — create/list/mark-read + dispatches email
│   │   └── escalation_service.py        # NEW — scheduled overdue-ticket check
│   ├── models/ticket.py             # MODIFIED — add response_due_at/resolution_due_at
│   ├── models/department.py         # MODIFIED — add last_round_robin_user_id
│   ├── services/ticket_service.py   # MODIFIED — call sla_service on create/priority-change; call assignment_service on create when unassigned
│   └── main.py                      # MODIFIED — register new routers; start/stop escalation background task
├── alembic/versions/
│   └── 0006_sla_automation.py       # NEW
└── tests/

frontend/
├── src/
│   ├── features/
│   │   ├── sla-policies/             # NEW
│   │   │   ├── api.ts
│   │   │   └── SlaPolicyAdminPage.tsx
│   │   └── notifications/            # NEW
│   │       ├── api.ts
│   │       └── NotificationBell.tsx  # dropdown/list, embedded in the app shell (not a route)
│   ├── features/tickets/TicketDetailPage.tsx  # MODIFIED — show SLA due times
│   ├── locales/{en,ar}/translation.json      # MODIFIED — add slaPolicies/notifications keys
│   └── app/router.tsx                        # MODIFIED — add /sla-policies route; App.tsx embeds NotificationBell
```

**Structure Decision**: Extends the existing web-application structure with `sla-policies` and
`notifications` vertical slices, plus modifications to existing `ticket_service.py`/`Ticket`
model to wire in SLA calculation and auto-assignment at the point tickets are already created/
updated (Constitution V — logic lives in services, not routers). No new top-level services in
`docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
