<!--
Sync Impact Report
==================
Version change: [TEMPLATE] → 1.0.0 (initial ratification)
Modified principles: N/A (first adoption; template placeholders replaced)
Added sections:
  - Core Principles I–VIII (Fixed Technology Stack, POC-First Implementation Philosophy,
    Strict Phased Development, Department/Branch as First-Class Entities,
    Layered Code Organization, Migration & Channel-Adapter Discipline,
    Security Baseline, Full Containerization via Docker Compose)
  - Technology Stack Reference (Section 2)
  - Development Workflow & Definition of Done (Section 3)
  - Governance
Removed sections: none (template placeholders only)
Deferred / TODO items: none — all placeholders resolved from user-supplied input.
Templates requiring follow-up: none checked in this run (constitution-only change per
  command scope guard); downstream /speckit.plan and /speckit.specify invocations should
  be reviewed against this constitution the next time they run.
-->

# Customer Support CRM Constitution

## Core Principles

### I. Fixed Technology Stack (NON-NEGOTIABLE)
The technology stack is fixed for the entire project and MUST NOT be substituted, swapped,
or "improved upon" in any phase without an explicit constitution amendment:
- Backend: Python, FastAPI. Route handlers MUST be `async def`; blocking/synchronous calls
  (e.g., blocking I/O, sync DB drivers, `requests` instead of an async HTTP client) MUST NOT
  appear on any async request path.
- ORM & Migrations: SQLAlchemy 2.0 async ORM. Alembic is the only sanctioned mechanism for
  schema change — manual schema edits (hand-written SQL DDL applied outside Alembic,
  editing DB state directly) are prohibited.
- Database: PostgreSQL.
- Frontend: React + TypeScript via Vite, React Query for all server-state data fetching,
  Tailwind CSS for styling.
- Auth: JWT-based authentication.
- Internationalization: react-i18next, with Arabic and English supported from the first
  UI screen onward; layouts MUST be RTL-aware from the start, not retrofitted later.
- AI stack (Phase 12 only, not before): OpenAI via its async SDK for LLM calls, with the
  API key sourced from `.env` and never hardcoded; Ollama's `nomic-embed-text:latest` for
  embeddings; ChromaDB as a persistent local-client vector store.
Rationale: A fixed stack removes an entire category of mid-project churn (framework
migrations, driver swaps) and keeps every phase's output composable with the next. Async-only
FastAPI is required because a single blocking call inside an async route can stall the whole
event loop and silently degrade every other in-flight request.

### II. POC-First Implementation Philosophy
Every feature is built POC-first: the simplest direct implementation that works end-to-end
on the happy path. Speculative abstraction, config-driven engines, plugin systems, and
premature optimization MUST NOT be introduced ahead of an actual, current need. Hardening,
edge-case handling, and configurability are explicit, separately-scoped later work — they
are not to be silently bundled into the first pass of a feature.
Rationale: Early abstraction guesses wrong more often than it guesses right, and the cost of
un-abstracting is lower than the cost of carrying the wrong abstraction through twelve phases.

### III. Strict Phased Development
Development proceeds strictly through the phases defined in PLAN.md, in order: Foundation →
Customer Management → Ticket Management → Agent Dashboard → Communication Channels → SLA &
Automation → Knowledge Base → Customer Portal → Reports & Management → Security &
Administration → Integrations → Platform Polish → AI Features. AI Features MUST always be
last. Each phase MUST have its own spec produced before implementation of that phase begins.
Work MUST NOT be pulled forward from a later phase into an earlier one, even when it looks
convenient (e.g., building an admin UI for an entity ahead of its designated phase).
Rationale: Phase ordering encodes real dependency and risk sequencing (e.g., AI features
depend on a mature ticket/knowledge corpus); pulling work forward reintroduces the
scope-creep and rework this ordering exists to prevent.

### IV. Department and Branch as First-Class Entities
Department and Branch are first-class data entities starting in Phase 0. Every new entity
that reasonably belongs to a department or branch MUST reference the corresponding
Department and/or Branch record (via foreign key), even before Phase 11 delivers the admin
UI for managing Departments and Branches directly.
Rationale: Retrofitting department/branch scoping onto entities after the fact requires
backfill migrations and touches every downstream query; establishing the reference at
creation time is nearly free by comparison.

### V. Layered Code Organization
The FastAPI backend MUST follow a layered structure: routers → services → models/schemas,
with a clear separation between Pydantic API schemas and SQLAlchemy DB models — a DB model
MUST NOT be returned directly as an API response body. The React frontend MUST be organized
by feature/domain (e.g., `features/tickets/`, `features/customers/`), not by file type
(e.g., not a global `components/`, `hooks/`, `services/` split at the top level).
Rationale: Layering keeps request-handling, business logic, and persistence independently
testable and replaceable; feature-based frontend organization keeps everything needed to
understand or change one feature co-located instead of scattered across parallel type-based
trees.

### VI. Migration and Channel-Adapter Discipline
Every table change MUST ship as an Alembic migration — no schema change is complete without
one. Every communication channel or integration adapter (email, WhatsApp, SMS, live chat,
ERP, webhooks, and any future channel) MUST implement a shared internal interface so that
providers can be added, removed, or swapped without modifying core ticket or customer logic.
Rationale: Alembic migrations are the project's only source of truth for schema history and
enable reliable rollback; a shared adapter interface prevents channel-specific logic from
leaking into core domain code and having to be untangled later.

### VII. Security Baseline
No secrets (API keys, credentials, connection strings) may live in source code — all secrets
are supplied via `.env`. Passwords MUST be hashed, never stored or logged in plaintext. JWT
expiry MUST be enforced on every protected route. From Phase 9 onward, audit logging MUST
capture actor, entity, and change for all mutations to tickets, customers, users, and
knowledge-base articles.
Rationale: These are baseline, non-negotiable protections for a system that stores customer
PII and support history; treating them as a Phase 9+ concern for audit logging (rather than
Phase 0) is an explicit, scoped exception — not a general license to defer security.

### VIII. Full Containerization via Docker Compose
The entire project MUST run via `docker compose up` from Phase 0 onward. Backend, frontend,
and PostgreSQL MUST be defined as services in `docker-compose.yml`; ChromaDB is added as a
service starting Phase 12. Host port mappings are fixed and MUST NOT change without explicit
user approval:
- Backend (FastAPI): host port 8002
- Frontend (React): host port 5732
No feature is considered done until it has been verified running correctly via
`docker compose up`. A local, non-Docker dev setup working is not sufficient evidence of
completion.
Rationale: Docker Compose parity from day one prevents "works on my machine" drift and
guarantees every phase hands off a runnable, reproducible system; fixed ports keep local
tooling, bookmarks, and scripts stable across the whole build.

## Technology Stack Reference

This section summarizes Principle I for quick lookup; Principle I is authoritative on conflict.

| Layer | Choice |
|---|---|
| Backend framework | FastAPI (async only) |
| Language | Python |
| ORM | SQLAlchemy 2.0 (async) |
| Migrations | Alembic |
| Database | PostgreSQL |
| Frontend build | Vite |
| Frontend framework | React + TypeScript |
| Data fetching | React Query |
| Styling | Tailwind CSS |
| Auth | JWT |
| i18n | react-i18next (Arabic + English, RTL-aware) |
| LLM (Phase 12) | OpenAI, async SDK, key via `.env` |
| Embeddings (Phase 12) | Ollama `nomic-embed-text:latest` |
| Vector store (Phase 12) | ChromaDB (persistent local client) |
| Orchestration | Docker Compose (backend :8002, frontend :5732) |

## Development Workflow & Definition of Done

- Each phase in PLAN.md gets its own spec (via `/speckit.specify`) before any implementation
  work for that phase starts; plans (`/speckit.plan`) and tasks are derived from that spec.
- A feature is not "done" until: it works end-to-end on its happy path (Principle II), any
  schema change has a corresponding Alembic migration (Principle VI), any new department/
  branch-scoped entity carries the correct foreign keys (Principle IV), and the feature has
  been verified running via `docker compose up` (Principle VIII) — not just under local
  non-Docker tooling.
- New channel/integration adapters are not considered done until they conform to the shared
  internal channel interface (Principle VI), regardless of how the underlying provider's SDK
  is shaped.
- Security-baseline items (Principle VII) apply to every phase from Phase 0 onward, except
  audit logging, which is explicitly scoped to begin at Phase 9.

## Governance

This constitution supersedes ad hoc practice for this project; where PLAN.md, a phase spec,
or a plan conflicts with this document, this document governs and the conflicting artifact
MUST be revised.

**Amendment procedure**: Amendments are proposed via an update to this file through
`/speckit.constitution`, describing the change and rationale. Any amendment that removes or
redefines a principle, or changes the fixed technology stack or fixed port mappings, requires
explicit user approval before being ratified.

**Versioning policy**: This constitution is versioned independently using semantic
versioning:
- MAJOR: Backward-incompatible governance changes — removing or redefining a principle,
  changing the fixed stack, or changing the fixed port mappings.
- MINOR: A new principle or section is added, or existing guidance is materially expanded.
- PATCH: Wording clarifications, typo fixes, and non-semantic refinements.

**Compliance review**: Every `/speckit.plan` and `/speckit.specify` invocation MUST be
evaluated against this constitution. Any deviation from a Core Principle in a plan or spec
MUST be called out explicitly and justified, or the plan/spec MUST be revised to comply.
Complexity or scope that conflicts with Principle II (POC-First) MUST be justified in the
plan's Complexity Tracking section, not silently included.

**Version**: 1.0.0 | **Ratified**: 2026-08-25 | **Last Amended**: 2026-08-25
