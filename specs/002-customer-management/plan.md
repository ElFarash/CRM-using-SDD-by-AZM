# Implementation Plan: Phase 1 — Customer Management

**Branch**: `002-customer-management` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-customer-management/spec.md`

## Summary

Add customer record management on top of the Phase 0 foundation: agents can create, search,
view, and edit `Customer` records (each optionally scoped to a Department/Branch), attach
free-text notes, upload file attachments, and record manual, append-only interaction-history
entries. Delivered as new FastAPI routers/services/models alongside the existing auth/org code,
new React feature screens under `frontend/src/features/customers/`, and new Alembic migrations —
no changes to the fixed stack, ports, or Phase 0 code's shape (Constitution I, V, VIII). Kept to
the thinnest working slice per Constitution II: no soft-delete/archival, no per-department
visibility restrictions, notes/attachments/history are simple create+list operations.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0 stack (FastAPI async, SQLAlchemy 2.0 async, Alembic,
React + Vite + React Query + Tailwind + react-i18next) plus `python-multipart` (already present,
used for file upload form parsing) — no new primary dependency is required.

**Storage**: PostgreSQL for structured data (customers, notes, interaction log, attachment
metadata); uploaded attachment files stored on a local filesystem volume mounted into the
backend container for this phase (see research.md) — no new storage service is introduced.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged from Phase 0.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services added to `docker-compose.yml`, only a new named volume for
attachment storage.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees from Phase 0.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (customer creation < 1 min, search < 10s, note visible < 2s).

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); Customer references Department/Branch as first-class entities (Constitution
IV); layered routers→services→models/schemas structure, feature-folder frontend organization
(Constitution V); no secrets in code (Constitution VII); fixed ports unchanged (Constitution
VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as Phase 0. Scope is
customer CRUD (create/list/search/view/edit, no delete), notes, attachments, and manual
interaction-history entries only — no ticket linkage yet (Phase 2), no automatic interaction
population (later phases), no per-department access restriction (deferred to Security &
Administration phase).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact Phase 0 stack; no new framework/library beyond what's already declared (`python-multipart` was already a Phase 0 dependency). | PASS |
| II. POC-First | No soft-delete, no versioning/audit trail on notes, no configurable storage backends, no per-file virus scanning/thumbnailing — plain create+list for notes/attachments/history. | PASS |
| III. Strict Phased Development | This is Phase 1 per PLAN.md; no Phase 2+ work (ticket linkage, automated interaction population, RBAC) pulled forward. | PASS |
| IV. Department/Branch First-Class | `Customer` carries optional `department_id`/`branch_id` FKs, consistent with the Phase 0 `User` model pattern. | PASS |
| V. Layered Code Organization | Backend: `routers/customers.py` → `services/customer_service.py` → `models/customer.py` + `schemas/customer.py`. Frontend: new `features/customers/` folder. | PASS |
| VI. Migration & Adapter Discipline | New tables (`customers`, `customer_notes`, `customer_attachments`, `customer_interactions`) ship via a new Alembic migration; no channel adapters involved in this phase (N/A). | PASS |
| VII. Security Baseline | Uploaded files validated for size/type before storage; no secrets introduced; existing JWT auth gates every new endpoint; audit logging remains correctly out of scope until Phase 9. | PASS |
| VIII. Full Containerization | No new services; a new named Docker volume holds attachment files so they survive container restarts; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/002-customer-management/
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
│   │   ├── customer.py              # NEW
│   │   ├── customer_note.py         # NEW
│   │   ├── customer_attachment.py   # NEW
│   │   └── customer_interaction.py  # NEW
│   ├── schemas/
│   │   └── customer.py              # NEW
│   ├── routers/
│   │   └── customers.py             # NEW
│   ├── services/
│   │   ├── customer_service.py            # NEW
│   │   └── attachment_storage.py          # NEW — local filesystem read/write helper
│   └── main.py                      # MODIFIED — register customers router
├── alembic/versions/
│   └── 0002_customer_management.py  # NEW
└── tests/                           # contract/integration tests for new endpoints

frontend/
├── src/
│   ├── features/
│   │   └── customers/               # NEW
│   │       ├── api.ts
│   │       ├── CustomerListPage.tsx
│   │       ├── CustomerCreatePage.tsx
│   │       ├── CustomerDetailPage.tsx      # hosts notes/attachments/history tabs
│   │       ├── CustomerEditForm.tsx
│   │       ├── CustomerNotes.tsx
│   │       ├── CustomerAttachments.tsx
│   │       └── CustomerInteractions.tsx
│   ├── locales/{en,ar}/translation.json    # MODIFIED — add customers.* keys
│   └── app/router.tsx                      # MODIFIED — add /customers routes
```

**Structure Decision**: Extends the existing web-application structure from Phase 0 (`backend/`
+ `frontend/`), adding a `customers` vertical slice to each side following the same
routers→services→models/schemas layering and feature-folder convention (Constitution V). No new
top-level services in `docker-compose.yml`; a new named volume (`attachments_data`) is added for
uploaded file storage.

## Complexity Tracking

*No constitution violations — table not needed.*
