# Implementation Plan: Security & Administration

**Branch**: `010-security-administration` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-security-administration/spec.md`

## Summary

Replace the current "any authenticated user can do anything" model with real RBAC: a
`Role`/`Permission`/`RolePermission` table set, a many-to-many `UserRole` assignment (a user
can hold more than one role per FR-002), and a `require_permission(code)` FastAPI dependency
that re-evaluates permissions on every request (no session-cached roles, per FR-012) and
fails closed on any evaluation error (FR-013). Every existing protected route across Phases
0–8 (users, org, customers, tickets, tasks, quick replies, SLA policies, KB articles,
notifications, channels, reports) gets that dependency applied per-operation instead of the
current bare `get_current_user` check. A new `AuditLogEntry` table + `audit_service.log(...)`
helper is called from the write path of tickets, customers, users, and KB articles, capturing
actor (with a durable name snapshot), entity, operation, timestamp, and field-level
before/after diff; a new `/api/audit-log` read endpoint (gated by `audit:view`) exposes it
filterable by entity type, actor, and date range. System configuration (categories,
priorities, SLA policies, canned replies, departments, branches) gains an `is_active` column
plus admin CRUD endpoints/pages where full CRUD doesn't already exist, gated by a
`config:manage` permission with `config:view` giving read-only access (FR-011).
Delivered as one new backend `rbac`/`audit` vertical (models, migration, services, routers)
plus a new frontend `admin` feature area (role management, audit log viewer, config screens),
with role-aware route guarding and conditional UI added to the existing app shell.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–9 stack only — FastAPI async, SQLAlchemy 2.0
async, PostgreSQL, Alembic, React + Vite + Tailwind + react-i18next + React Query,
`frontend/src/shared/api.ts`. No new backend or frontend dependency is introduced; RBAC is
implemented with the existing ORM/relationship tooling and a plain FastAPI dependency, not a
third-party authorization library (consistent with Constitution II — POC-first, no
speculative framework).

**Storage**: PostgreSQL. New tables: `roles`, `permissions`, `role_permissions` (junction),
`user_roles` (junction), `audit_log_entries`. Altered tables: `ticket_categories`,
`ticket_priorities`, `sla_policies`, `quick_replies`, `departments`, `branches` each gain a
non-null `is_active` boolean (default `true`). `users` gains no new column — role is entirely
represented via the `user_roles` junction, not a column on `users` (supports FR-002's
"one or more roles per user" directly, avoids a redundant/ambiguous single-role column
alongside a multi-role join table).

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library
(frontend) — unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees with new `rbac`/`audit` and `admin` vertical slices, plus targeted edits to
every existing protected router to apply permission checks.

**Performance Goals**: A permission check adds at most one additional indexed query (user's
roles → permissions, via a joined query) per request; no measurable latency regression at
POC scale (low tens of concurrent staff users, same as prior phases).

**Constraints**: Async-only FastAPI routes (Constitution I); layered
routers→services→models/schemas structure on the backend, feature-folder + Tailwind +
i18next on the frontend (Constitution V); every schema change ships as an Alembic migration
(Constitution VI); audit logging is now in scope per Constitution VII ("From Phase 9 onward,
audit logging MUST capture actor, entity, and change for all mutations to tickets,
customers, users, and knowledge-base articles") — this plan implements exactly that scope,
not a system-wide audit of every table; fail-closed permission evaluation (FR-013) is a hard
requirement, not a nice-to-have; no `docker-compose.yml` topology or port changes
(Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users, POC-scale data volume as prior
phases. Permission granularity is coarse (one `config:view`/`config:manage` pair covering all
six system-configuration item types, rather than a separate permission per item type) —
a deliberate POC-first simplification documented in research.md, not a spec gap. Customer
portal (Phase 7) is explicitly out of scope per spec.md Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | No new dependency of any kind — RBAC and audit logging are built entirely from the existing FastAPI/SQLAlchemy/Alembic/React stack. | PASS |
| II. POC-First | Permission model is a flat role→permission→user graph with no rule engine, no attribute-based access control, no per-record ACLs; audit log has no diffing library (plain before/after JSON snapshot of changed fields); config permission is coarse-grained (2 permissions, not 12) — simplest thing that satisfies FR-001–FR-013. | PASS |
| III. Strict Phased Development | This is Phase 9 per PLAN.md; it only retrofits permission checks onto Phases 0–8's already-built routes and adds the audit/config screens PLAN.md names for this phase — it does not pull forward Phase 10/11 scope (no public API keys, no branding, no org-chart UI). | PASS |
| IV. Department/Branch First-Class | No new entity introduced by this phase needs department/branch scoping — roles/permissions are global (an Admin is an Admin everywhere), audit log entries inherit traceability from the entity they describe. Departments/branches themselves gain `is_active` + admin CRUD, consistent with their existing first-class status. | PASS |
| V. Layered Code Organization | Backend: `models/rbac.py`, `models/audit_log_entry.py` → `services/rbac_service.py`, `services/audit_service.py` → `routers/roles.py`, `routers/audit_log.py` (+ edits to existing routers) → `schemas/rbac.py`, `schemas/audit_log.py`. Frontend: new `features/admin/` (roles, audit log, config sub-pages), each existing config feature (`sla-policies`, `quick-replies`, `org`) gets its screens moved under permission-gated access rather than a parallel structure. | PASS |
| VI. Migration & Adapter Discipline | Every new table and every altered table (the six `is_active` additions) ships in one Alembic migration, `0009_security_administration.py`, chained after `0008_customer_portal.py`. No channel/integration adapters are touched by this phase. | PASS |
| VII. Security Baseline | This phase *is* the phase that fulfills Constitution VII's audit-logging clause; fail-closed permission evaluation and no plaintext secrets are maintained; JWT expiry enforcement is unchanged from Phase 0. | PASS |
| VIII. Full Containerization | No new services, volumes, or port changes; feature is not "done" until re-verified via `docker compose up`, including confirming the seeded Admin role can still manage the system after the migration runs. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/010-security-administration/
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
│   └── 0009_security_administration.py   # NEW — roles, permissions, role_permissions,
│                                          #       user_roles, audit_log_entries;
│                                          #       is_active on ticket_categories,
│                                          #       ticket_priorities, sla_policies,
│                                          #       quick_replies, departments, branches
├── src/
│   ├── models/
│   │   ├── rbac.py                       # NEW — Role, Permission, RolePermission, UserRole
│   │   ├── audit_log_entry.py            # NEW — AuditLogEntry
│   │   ├── ticket_category.py            # MODIFIED — is_active column
│   │   ├── ticket_priority.py            # MODIFIED — is_active column
│   │   ├── sla_policy.py                 # MODIFIED — is_active column
│   │   ├── quick_reply.py                # MODIFIED — is_active column
│   │   ├── department.py                 # MODIFIED — is_active column
│   │   ├── branch.py                     # MODIFIED — is_active column
│   │   └── user.py                       # MODIFIED — `roles` relationship (via user_roles)
│   ├── schemas/
│   │   ├── rbac.py                       # NEW — RoleCreate/Out, PermissionOut, RoleAssignmentUpdate
│   │   ├── audit_log.py                  # NEW — AuditLogEntryOut, AuditLogListResponse
│   │   └── auth.py                       # MODIFIED — UserOut gains `roles: list[str]`, `permissions: list[str]`
│   ├── security/
│   │   └── permissions.py                # NEW — require_permission(code) dependency, fail-closed
│   ├── services/
│   │   ├── rbac_service.py               # NEW — role CRUD, assignment, permission resolution for a user
│   │   ├── audit_service.py              # NEW — log(actor, entity_type, entity_id, action, changes)
│   │   ├── ticket_service.py             # MODIFIED — calls audit_service.log on create/update/delete
│   │   ├── customer_service.py           # MODIFIED — same
│   │   ├── user_service.py               # MODIFIED — same
│   │   └── article_service.py            # MODIFIED — same
│   ├── routers/
│   │   ├── roles.py                      # NEW — /api/roles CRUD + assignment endpoints
│   │   ├── audit_log.py                  # NEW — GET /api/audit-log (filterable)
│   │   ├── tickets.py                    # MODIFIED — require_permission on each route
│   │   ├── customers.py                  # MODIFIED — same
│   │   ├── users.py                      # MODIFIED — same
│   │   ├── org.py                        # MODIFIED — same + is_active-aware create/update/deactivate
│   │   ├── sla_policies.py               # MODIFIED — same
│   │   ├── quick_replies.py              # MODIFIED — same
│   │   ├── kb_articles.py                # MODIFIED — same
│   │   ├── tasks.py                      # MODIFIED — same
│   │   ├── channels.py                   # MODIFIED — same
│   │   ├── notifications.py              # MODIFIED — same
│   │   ├── dashboard.py                  # MODIFIED — same
│   │   ├── reports.py                    # MODIFIED — same
│   │   └── ticket_lookup (categories/priorities router) # MODIFIED — CRUD + is_active + permission
│   ├── seed.py                            # MODIFIED — seed Permission rows, Admin/Supervisor/Agent
│   │                                      #            Role rows, assign Admin role to seeded admin user
│   └── main.py                            # MODIFIED — register roles.py, audit_log.py routers
└── tests/

frontend/
├── src/
│   ├── shared/
│   │   └── api.ts                        # MODIFIED (if needed) — no change expected, same fetch wrapper
│   ├── features/
│   │   ├── auth/
│   │   │   ├── AuthContext.tsx           # MODIFIED — UserOut gains roles/permissions, exposes hasPermission()
│   │   │   └── ProtectedRoute.tsx        # MODIFIED — optional `requires="permission:code"` prop
│   │   └── admin/                        # NEW
│   │       ├── api.ts
│   │       ├── RoleListPage.tsx
│   │       ├── RoleEditPage.tsx
│   │       ├── UserRoleAssignmentPage.tsx
│   │       └── AuditLogPage.tsx
│   ├── tickets/
│   │   └── TicketLookupAdminPage.tsx     # MODIFIED — is_active toggle for categories/priorities
│   ├── locales/{en,ar}/translation.json  # MODIFIED — add admin/rbac/audit keys
│   └── app/router.tsx                    # MODIFIED — add /admin/* routes, permission-gate existing
│                                          #            /ticket-settings, /sla-policies,
│                                          #            /quick-replies, /org routes
│   └── app/LandingPage.tsx               # MODIFIED — nav entries conditional on permission
```

**Structure Decision**: Extends the existing web-application structure with a backend
`rbac`/`audit` vertical (new models/services/routers) and a frontend `admin` feature area,
following the same routers→services→models/schemas layering and feature-folder convention
(Constitution V) already established by Phases 1–8. Existing admin-ish screens
(`sla-policies`, `quick-replies`, `org`, `ticket-settings`) are not duplicated — they gain
permission gating and an `is_active` toggle in place. Only genuinely new capability (role
management, user-role assignment, audit log viewing) lives under the new `admin` feature. No
new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
