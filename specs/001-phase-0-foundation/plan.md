# Implementation Plan: Phase 0 — Foundation

**Branch**: `001-phase-0-foundation` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-phase-0-foundation/spec.md`

## Summary

Stand up the Customer Support CRM's foundation: a JWT-secured sign-in flow, a bilingual
(Arabic/English) RTL-aware UI shell with one authenticated landing screen, and read-only
Department/Branch data exposed via a first API so every later phase can attach records to an
organizational scope from day one. Delivered as a FastAPI backend + React/Vite frontend, both
running via Docker Compose alongside PostgreSQL, per the project constitution's fixed stack and
POC-first philosophy — this phase builds the thinnest end-to-end slice (login → landing →
departments/branches list), not a fully hardened auth system.

## Technical Context

**Language/Version**: Python 3.12 (backend), TypeScript 5.x (frontend)

**Primary Dependencies**: FastAPI (async), SQLAlchemy 2.0 (async), Alembic, `python-jose`
(JWT), `passlib[bcrypt]` (password hashing), Uvicorn; React 18 + Vite, React Query,
react-i18next, Tailwind CSS

**Storage**: PostgreSQL (via `asyncpg` driver)

**Testing**: pytest + `httpx.AsyncClient` (backend contract/integration tests), Vitest +
React Testing Library (frontend)

**Target Platform**: Linux containers via Docker Compose (backend :8002, frontend :5732)

**Project Type**: Web application (frontend + backend)

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (sign-in round trip < 10s, system ready < 5 min after `docker compose up`) — no
additional throughput/latency targets are set in Phase 0.

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); Department/Branch are first-class, referenceable entities (Constitution IV);
fixed host ports 8002 (backend) / 5732 (frontend) (Constitution VIII); no secrets in code
(Constitution VII).

**Scale/Scope**: Single-tenant internal tool; expected low tens of concurrent staff users at
this stage. Scope is limited to sign-in, sign-out, session/token expiry, language switching, and
a read-only Departments/Branches list — no CRUD UI for departments/branches (that is Phase 11),
no password reset, no fine-grained roles/permissions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | FastAPI (async), SQLAlchemy 2.0 async, Alembic, PostgreSQL, React+TS+Vite, React Query, Tailwind, JWT, react-i18next — all used, nothing substituted. AI stack not touched (correctly out of scope until Phase 12). | PASS |
| II. POC-First | Scope is the thinnest working slice: one login form, one landing page, one read-only list. No role/permission engine, no password-reset flow, no configurable auth providers. | PASS |
| III. Strict Phased Development | This is Phase 0 per PLAN.md; no later-phase work (e.g., Dept/Branch admin UI, RBAC) pulled forward. | PASS |
| IV. Department/Branch First-Class | Department and Branch are modeled as real tables now, exposed read-only, ready for later entities to reference via FK. | PASS |
| V. Layered Code Organization | Backend: routers → services → models/schemas with Pydantic/SQLAlchemy separation. Frontend: feature-folder structure (`features/auth/`, `features/org/`). | PASS |
| VI. Migration & Adapter Discipline | User/Department/Branch tables created via Alembic migrations; no channel adapters in this phase (N/A). | PASS |
| VII. Security Baseline | Passwords hashed (bcrypt via passlib); JWT expiry enforced; secrets via `.env`; audit logging correctly deferred to Phase 9 per constitution. | PASS |
| VIII. Full Containerization | docker-compose.yml defines backend (:8002), frontend (:5732), postgres from this phase; feature is not "done" until verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/001-phase-0-foundation/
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
│   ├── main.py                  # FastAPI app entrypoint
│   ├── config.py                # Settings loaded from .env
│   ├── db.py                    # Async SQLAlchemy engine/session
│   ├── models/                  # SQLAlchemy models
│   │   ├── user.py
│   │   ├── department.py
│   │   └── branch.py
│   ├── schemas/                 # Pydantic request/response schemas
│   │   ├── auth.py
│   │   └── org.py
│   ├── routers/                 # FastAPI routers (thin)
│   │   ├── auth.py
│   │   └── org.py
│   ├── services/                # Business logic
│   │   ├── auth_service.py
│   │   └── org_service.py
│   └── security/
│       ├── hashing.py
│       └── jwt.py
├── alembic/
│   ├── versions/
│   └── env.py
├── tests/
│   ├── contract/
│   ├── integration/
│   └── unit/
├── Dockerfile
└── pyproject.toml

frontend/
├── src/
│   ├── app/                     # App shell, router, i18n init
│   ├── features/
│   │   ├── auth/                # Login page, auth API hooks, token storage
│   │   └── org/                 # Departments/Branches read-only views
│   ├── locales/
│   │   ├── en/
│   │   └── ar/
│   └── shared/                  # Cross-feature UI primitives
├── tests/
├── Dockerfile
├── package.json
└── vite.config.ts

docker-compose.yml
.env.example
```

**Structure Decision**: Web application split into `backend/` (FastAPI, layered
routers→services→models/schemas per Constitution V) and `frontend/` (React/Vite, organized by
feature per Constitution V), orchestrated by a root `docker-compose.yml` (Constitution VIII).
This is Option 2 (web application) from the standard structure choices.

## Complexity Tracking

*No constitution violations — table not needed.*
