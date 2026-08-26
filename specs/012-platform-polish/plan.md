# Implementation Plan: Platform Polish

**Branch**: `012-platform-polish` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-platform-polish/spec.md`

## Summary

Close out the platform-quality gaps left open across Phases 0–10: (1) a full i18n/RTL audit
and fix pass — the react-i18next + `dir`-attribute-switching infrastructure from Phase 0 is
already production-ready (confirmed via code inspection), so this is a *content and
discipline* pass (finding and translating missed strings, fixing RTL-unsafe layout patterns)
rather than new infrastructure; (2) a mobile-responsive pass across every existing screen,
reusing Tailwind's existing (unconfigured, default) breakpoints rather than introducing a
new design system; (3) extending the already-working Department/Branch CRUD (from Phase 9)
with assignment-summary counts, a deactivation-warning flow, and — the genuinely new
backend work in this phase — `department_id`/`branch_id` query-param filtering added to the
tickets, customers, and reports list endpoints and their corresponding frontend list pages;
(4) a new, deliberately-scoped custom branding feature (logo + one primary theme color,
organization-wide, not per-branch) — a new `BrandingConfiguration` singleton row, a public
`GET /api/branding` endpoint (unauthenticated, since the login screen and customer portal
need it before login), an admin-gated update endpoint reusing the existing attachment-storage
pattern for the logo file, a small CSS-custom-property theming layer applied to a limited set
of brand-visible surfaces (nav bar, primary buttons, links, login/portal accent — not a full
Tailwind reskin), and extending the existing plain-text-only `email_service.py` to send a
multipart HTML alternative carrying the logo/color when branding is configured.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–11 stack only — FastAPI async, SQLAlchemy 2.0
async, PostgreSQL, Alembic, React + Vite + Tailwind + react-i18next + React Query. No new
frontend dependency — responsive work uses Tailwind's built-in `sm:`/`md:`/`lg:` breakpoints
(already in use, per the Explore report), and theming uses plain CSS custom properties (no
theming library). No new backend dependency — outbound HTML email uses Python's stdlib
`email.mime` (multipart/alternative + inline image), consistent with `email_service.py`'s
existing use of the stdlib `email` package for plain text.

**Storage**: PostgreSQL. One new table: `branding_configuration` (single-row/singleton
pattern, no FK — see data-model.md). No changes to `departments`/`branches` schemas
themselves (already first-class since Phase 0, per spec.md Assumptions) — Department/Branch
"assignment summary" counts are computed via aggregate queries at read time, not stored
columns. No schema change to `tickets`/`customers` — they already carry `department_id`/
`branch_id` FKs from Phase 0; this phase only adds the missing *query filters* on top of
existing columns.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library
(frontend) — unchanged. RTL/i18n and responsive-layout verification is manual/visual QA per
quickstart.md (no automated visual-regression tooling introduced — out of proportion for a
POC per Constitution II), backed by a scripted leaf-key-parity check between `en`/`ar`
translation files (the same technique used to verify Phase 9's and Phase 10's frontend
passes).

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes. The branding logo is stored
under the existing `attachments_data` volume (a new `branding/` subdirectory), not a new
volume.

**Project Type**: Web application (frontend + backend) — this phase is unusually
wide-reaching: the i18n and responsive stories touch nearly every existing frontend file
(fixes, not new files), while the org-filtering and branding stories add a bounded set of new
backend/frontend files, matching the existing layered/feature-folder conventions.

**Performance Goals**: No performance targets beyond existing baselines — this phase is a
quality/coverage pass, not a scale change. Department/branch filters add one indexed `WHERE`
clause to existing list queries; the branding config is fetched once per app load (public,
cacheable) not per-request.

**Constraints**: Async-only FastAPI routes (Constitution I); layered
routers→services→models/schemas, feature-folder + Tailwind + i18next on the frontend
(Constitution V); any schema change ships as an Alembic migration (Constitution VI —
applies to the new `branding_configuration` table); Department/Branch management and
branding configuration are gated by the existing `config:manage`/`config:view` permissions
from Phase 9 (extending that permission's existing "categories, priorities, SLA policies,
canned replies, departments, branches" scope to also cover "branding," rather than minting a
new permission — consistent with Phase 9's coarse-grained, POC-first permission philosophy);
every admin-facing change in this phase is audit-logged via the existing `audit_service`,
consistent with Constitution VII; no `docker-compose.yml` topology or port changes
(Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users, POC-scale data volume as prior
phases. i18n/RTL and responsive work covers every screen delivered through Phase 10
(Integrations), per spec.md Assumptions — Phase 12 (AI Features, not yet built) is out of
scope by definition. Branding is organization-wide (one logo/color for the whole instance),
not per-branch, per spec.md's explicit Assumption — a deliberately smaller scope than a full
white-label/multi-tenant theming system.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | No new dependency — RTL/i18n and theming reuse existing react-i18next/Tailwind/CSS; HTML email uses Python's stdlib `email.mime`, not a new templating library. | PASS |
| II. POC-First | Branding is intentionally narrow (one logo, one color, org-wide, applied to a limited set of "brand surfaces" rather than a full design-token reskin of every Tailwind class); no visual-regression test tooling introduced for the RTL/responsive QA pass — manual quickstart-driven verification instead, matching this project's existing QA approach. | PASS |
| III. Strict Phased Development | This is Phase 11 per PLAN.md; it polishes exactly the four areas PLAN.md's own Phase 11 section names (i18n/RTL, mobile-responsive, multi-department/branch workflows, custom branding) and does not pull forward Phase 12 (AI) scope. | PASS |
| IV. Department/Branch First-Class | This phase is largely *in service of* Principle IV's original intent — Department/Branch have carried FKs since Phase 0, and this phase finally delivers the UI/filtering workflows PLAN.md always deferred to this point; no new entity introduced here needs department/branch scoping itself (branding is explicitly org-wide, not branch-scoped, per spec.md Assumptions). | PASS |
| V. Layered Code Organization | Backend: `models/branding_configuration.py` → `services/branding_service.py`, extensions to `org_service.py`/`ticket_service.py`/`customer_service.py`/`reports_service.py` for filtering/summaries → `routers/branding.py`, extensions to `routers/org.py`/`tickets.py`/`customers.py`/`reports.py` → `schemas/branding.py`. Frontend: extends existing `features/org/`, `features/tickets/`, `features/customers/`, `features/reports/` feature folders in place; new `features/admin/BrandingSettingsPage.tsx` alongside Phase 9/10's admin pages. | PASS |
| VI. Migration & Adapter Discipline | One new migration, `0011_platform_polish.py`, for `branding_configuration`. No channel/integration adapters touched. | PASS |
| VII. Security Baseline | Branding logo upload validated for type/size (FR-014) reusing the existing `attachment_storage.py` validation pattern; every admin mutation (org CRUD, branding update) is audit-logged and permission-gated, extending rather than bypassing Phase 9's baseline; the public `GET /api/branding` endpoint exposes only non-sensitive display data (logo URL, color), no secrets. | PASS |
| VIII. Full Containerization | No new services/volumes/ports — branding logo reuses the existing `attachments_data` volume under a new subdirectory; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/012-platform-polish/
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
├── alembic/versions/
│   └── 0011_platform_polish.py           # NEW — branding_configuration table
├── src/
│   ├── models/
│   │   └── branding_configuration.py     # NEW — BrandingConfiguration (singleton row)
│   ├── schemas/
│   │   └── branding.py                   # NEW — BrandingOut, BrandingUpdate
│   ├── services/
│   │   ├── branding_service.py           # NEW — get_active(), update() (logo upload + color)
│   │   ├── org_service.py                # MODIFIED — assignment-summary counts, deactivation-warning check
│   │   ├── ticket_service.py             # MODIFIED — department_id/branch_id filter on list_tickets
│   │   ├── customer_service.py           # MODIFIED — department_id/branch_id filter on list_customers
│   │   ├── reports_service.py            # MODIFIED — department_id/branch_id filter on all 4 reports
│   │   └── email_service.py              # MODIFIED — HTML multipart/alternative variant using branding, plain-text fallback preserved
│   ├── routers/
│   │   ├── branding.py                   # NEW — GET /api/branding (public), PATCH /api/branding (config:manage)
│   │   ├── org.py                        # MODIFIED — assignment-summary fields on department/branch responses, deactivation-warning response
│   │   ├── tickets.py                    # MODIFIED — department_id/branch_id query params
│   │   ├── customers.py                  # MODIFIED — department_id/branch_id query params
│   │   └── reports.py                    # MODIFIED — department_id/branch_id query params
│   ├── seed.py                            # MODIFIED — seed a default BrandingConfiguration row (no logo, default color)
│   └── main.py                            # MODIFIED — register branding.router
└── tests/

frontend/
├── src/
│   ├── app/
│   │   ├── i18n.ts                        # UNCHANGED — infra already correct, per research.md
│   │   └── ThemeProvider.tsx              # NEW — reads GET /api/branding once, sets CSS custom properties on :root
│   ├── features/
│   │   ├── org/
│   │   │   └── OrgOverviewPage.tsx       # MODIFIED — assignment-summary display, deactivation-warning modal
│   │   ├── tickets/
│   │   │   └── TicketListPage.tsx        # MODIFIED — department/branch filter controls
│   │   ├── customers/
│   │   │   └── CustomerListPage.tsx      # MODIFIED — department/branch filter controls
│   │   ├── reports/
│   │   │   └── */*.tsx                    # MODIFIED — department/branch filter alongside existing date-range filter
│   │   └── admin/
│   │       ├── api.ts                     # MODIFIED — branding get/update calls
│   │       └── BrandingSettingsPage.tsx   # NEW — logo upload + color picker, live preview
│   ├── locales/{en,ar}/translation.json  # MODIFIED — branding + org-filter i18n keys, plus the full i18n audit-pass fixes across every existing namespace
│   ├── index.css                          # MODIFIED — CSS custom property defaults (brand color fallback), mobile-responsive utility touch-ups
│   └── app/router.tsx                    # MODIFIED — add /admin/branding route (config:manage); wrap app root with ThemeProvider
```

**Structure Decision**: This phase is deliberately structured as two very different kinds of
work in the same feature: (a) a *sweep* across nearly every existing frontend file for the
i18n/RTL and responsive stories — no new files, targeted fixes — and (b) a *bounded addition*
of new backend/frontend files for the org-filtering and branding stories, following the exact
layered/feature-folder conventions established in every prior phase. No new top-level
services in `docker-compose.yml`; the branding logo reuses the existing `attachments_data`
volume.

## Complexity Tracking

*No constitution violations — table not needed.*
