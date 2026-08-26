# Implementation Plan: Phase 8 — Reports & Management

**Branch**: `009-reports-management` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-reports-management/spec.md`

## Summary

Give managers four on-demand reports (ticket volume, SLA performance, agent performance, CSAT)
plus one consolidated dashboard page combining all four with a shared time-period selector, all
computed on the fly from existing data — no new persistent entities. SLA "met vs. breached"
reuses the exact breach definition Phase 5's `escalation_service.py` already established
(response is "met" once a ticket leaves `open` before `response_due_at`; resolution is "met"
once a ticket reaches `resolved`/`closed` before `resolution_due_at`) rather than inventing a
second, possibly-inconsistent definition. Since `Ticket` has no `resolved_at`/`closed_at`
columns, both the response and resolution "when did this actually happen" timestamps are
derived from `TicketEvent`'s existing status-change history via a `DISTINCT ON` query, avoiding
new schema purely to duplicate what the event log already records. Delivered as one new
`reports_service.py`/`reports.py` router pair on the backend and a new
`frontend/src/features/reports/` vertical slice with four report pages plus a consolidated
`ManagementDashboardPage`, using Recharts for the "basic charts" PLAN.md's Phase 8 description
calls for (a new frontend dependency, explicitly named in PLAN.md's own Phase 8 section, not an
ad-hoc addition). No changes to the fixed stack beyond that one explicitly-planned charting
library, no port/`docker-compose.yml` changes.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–7 stack (FastAPI async, SQLAlchemy 2.0 async,
PostgreSQL, React + Vite + Tailwind + react-i18next, `frontend/src/shared/api.ts`) plus one new
frontend dependency: **Recharts**, explicitly called for by PLAN.md's Phase 8 description
("charts via Recharts"). No new backend dependency — all report queries use SQLAlchemy Core/ORM
aggregate queries and one raw-SQL `DISTINCT ON` query (PostgreSQL-native, no extension needed),
consistent with Phase 6's precedent of using raw `text()` SQL for a query the ORM can't express
cleanly.

**Storage**: PostgreSQL — no schema changes. All four reports read from the existing `tickets`,
`ticket_events`, `users`, `ticket_categories`, and `ticket_priorities` tables (CSAT fields
already added to `tickets` in Phase 7).

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees with a new `reports` vertical slice on both sides.

**Performance Goals**: Consolidated dashboard renders all four sections within 5 seconds on
typical support-team data volume (SC-005) — achievable with straightforward aggregate SQL
queries at POC scale (no caching/pre-aggregation layer needed yet).

**Constraints**: Async-only FastAPI routes (Constitution I); layered
routers→services→models/schemas structure, Tailwind + full i18next coverage on new UI
(Constitution V); every report endpoint requires `get_current_user` (staff-only, per FR-009 —
no finer-grained role check yet, correctly deferred to Phase 9 per spec.md Assumptions); no
schema changes means no new Alembic migration is needed this phase (Constitution VI still
applies — it simply has nothing to migrate); no changes to `docker-compose.yml` service
topology or fixed ports (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users, POC-scale ticket volume as prior
phases. Scope is exactly the four reports plus the consolidated dashboard from spec.md — no
CSV/PDF export, no scheduled/emailed reports, no custom chart-building, no drill-down from a
chart back into the underlying ticket list (all explicitly deferred per spec.md Assumptions).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack; Recharts is the one new dependency, but it is explicitly named by PLAN.md's own Phase 8 description ("charts via Recharts"), not an ad-hoc substitution — no constitution amendment implied, since PLAN.md itself already anticipated this addition at this phase. | PASS |
| II. POC-First | No new persistent entities, no pre-aggregation/caching layer, no report-builder/custom-query UI, no export/scheduling — four fixed-shape reports plus one fixed-layout dashboard, computed on demand. | PASS |
| III. Strict Phased Development | This is Phase 8 per PLAN.md; role-based report access restriction is explicitly deferred to Phase 9 (Security & Administration) per spec.md Assumptions, not pulled forward. | PASS |
| IV. Department/Branch First-Class | Reports are org-wide in this phase (no per-department/branch report scoping was requested by spec.md or PLAN.md); this matches Phase 6's precedent of KB content being org-wide by default absent a specific per-department requirement. | PASS |
| V. Layered Code Organization | Backend: `routers/reports.py` → `services/reports_service.py` → reads existing `Ticket`/`TicketEvent`/`User`/`TicketCategory`/`TicketPriority` models + new `schemas/reports.py`. Frontend: `features/reports/`, all Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | No schema change in this phase, so no migration is required; no channel/integration adapters involved (N/A). | PASS |
| VII. Security Baseline | Every report endpoint gated by `get_current_user` (FR-009); no secrets introduced; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes/port changes; `package.json` gains one new frontend dependency, installed via the existing Docker build (no compose topology change); feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/009-reports-management/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── schemas/
│   │   └── reports.py                   # NEW — request query params + response shapes for all 4 reports
│   ├── routers/
│   │   └── reports.py                   # NEW — GET /api/reports/{ticket-volume,sla-performance,agent-performance,csat}
│   ├── services/
│   │   └── reports_service.py           # NEW — ticket_volume, sla_performance, agent_performance, csat_report
│   └── main.py                          # MODIFIED — register reports router
└── tests/

frontend/
├── package.json                          # MODIFIED — add recharts dependency
├── src/
│   ├── features/
│   │   └── reports/                      # NEW
│   │       ├── api.ts
│   │       ├── DateRangePicker.tsx        # shared time-period selector (presets + custom range)
│   │       ├── TicketVolumeReportPage.tsx
│   │       ├── SlaPerformanceReportPage.tsx
│   │       ├── AgentPerformanceReportPage.tsx
│   │       ├── CsatReportPage.tsx
│   │       └── ManagementDashboardPage.tsx  # composes the 4 report sections + shared DateRangePicker
│   ├── locales/{en,ar}/translation.json  # MODIFIED — add reports keys
│   └── app/router.tsx                    # MODIFIED — add /reports/* routes
│   └── app/LandingPage.tsx               # MODIFIED — nav entry to the dashboard
```

**Structure Decision**: Extends the existing web-application structure with a `reports`
vertical slice, following the same routers→services→models/schemas layering and feature-folder
convention (Constitution V). The consolidated dashboard is a frontend composition of the four
existing report API calls (run in parallel with a shared date range), not a fifth backend
endpoint that duplicates their logic — avoids maintaining two versions of the same aggregation.
No new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
