# Implementation Plan: Phase 7 — Customer Portal

**Branch**: `008-customer-portal` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-customer-portal/spec.md`

## Summary

Give customers a self-service portal, separate from the staff app, to sign up/sign in, submit
and track their own tickets (including replying to agents), browse/search the existing
knowledge base, and rate a ticket 1–5 (with optional comment) once it is closed. Portal
identity is implemented by adding `portal_password_hash`/`portal_account_created_at` columns
directly onto the existing `Customer` row (no separate join table — one customer has at most
one portal account) rather than introducing a new "Portal Account" table, since a 1:1
relationship with no independent lifecycle needs no extra table (Constitution II, POC-First).
Portal auth reuses the existing JWT mechanism (`create_access_token`/`decode_access_token`,
`hash_password`/`verify_password`) with a `typ` claim added to distinguish customer tokens
from staff tokens sharing the same secret, so a leaked/misused token from one audience is
rejected by the other's dependency. Portal-submitted tickets and portal replies reuse the
exact same `Ticket`/`ChannelMessage` machinery every other channel already uses
(`ticket_service.create_ticket`, `intake_service.append_to_ticket`), registered under a new
`"portal"` channel type with its own `PortalAdapter` (per Constitution VI) so an agent's
existing reply endpoint continues to work unmodified for portal-originated tickets. CSAT adds
three nullable columns to `Ticket` (`csat_rating`, `csat_comment`, `csat_submitted_at`); the
rating fields are cleared exactly at the moment a ticket transitions into `closed` from a
non-closed status *and* had a prior rating, so a ticket that is reopened and re-closed becomes
eligible for a fresh rating without a separate ratings-history table. Delivered as a new
backend router/service pair plus a new customer-facing React app area
(`frontend/src/features/portal/`) with its own auth context and route guard, entirely separate
from the staff `AuthContext`/router tree. No changes to the fixed stack, ports, or
`docker-compose.yml` topology.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–6 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, PostgreSQL, `passlib`/`python-jose` already in use for staff auth, React + Vite +
Tailwind + react-i18next, `frontend/src/shared/api.ts`) — no new primary dependency required.
Reuses Phase 6's `article_service` for portal KB browse/search and Phase 4/5's channel-adapter
and `intake_service` machinery for portal ticket submission/reply.

**Storage**: PostgreSQL, extending the schema with: `customers.portal_password_hash` (nullable
`VARCHAR(255)`), `customers.portal_account_created_at` (nullable `TIMESTAMPTZ`);
`tickets.csat_rating` (nullable `SMALLINT`, `CHECK` 1–5), `tickets.csat_comment` (nullable
`TEXT`), `tickets.csat_submitted_at` (nullable `TIMESTAMPTZ`). No new tables.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees with a new portal-facing router/service pair and a new frontend feature area
with its own route tree, mounted alongside (not inside) the existing staff app.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (sign-up-to-first-ticket under 2 minutes; portal KB search relevant within top 3).

**Constraints**: Async-only FastAPI routes (Constitution I); all schema changes via Alembic
(Constitution VI); layered routers→services→models/schemas structure, Tailwind + full i18next
coverage on new UI (Constitution V); portal endpoints authenticated via a new
`get_current_customer` dependency mirroring `get_current_user` (Constitution VII) — no portal
endpoint is left unauthenticated except sign-up/sign-in themselves; the new `"portal"` channel
type MUST implement the shared `ChannelAdapter` interface (Constitution VI); no changes to
`docker-compose.yml` service topology or fixed ports (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-users POC assumption as prior phases, now also
covering an unbounded-but-small number of customer-facing portal accounts. Scope is: portal
sign-up/sign-in/sign-out, "My Tickets" list + detail + reply, portal KB browse/search (reusing
Phase 6's ranking, no new search infrastructure), and one-rating-per-closure CSAT capture. No
password reset/magic-link flow, no customer profile editing, no attachment upload from the
portal, no live chat — all explicitly deferred per spec.md Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | Reuses the exact existing stack (FastAPI, SQLAlchemy async, Alembic, PostgreSQL, React/Vite/Tailwind/react-i18next, JWT); no new technology introduced. | PASS |
| II. POC-First | Portal account fields added directly to `Customer` instead of a new join table (no independent lifecycle needed); CSAT uses 3 nullable columns instead of a ratings-history table; no password reset flow, no rich profile editing — thinnest slice that satisfies the spec. | PASS |
| III. Strict Phased Development | This is Phase 7 per PLAN.md; no later-phase work pulled forward — reporting/aggregate CSAT trends (Phase 8), RBAC/audit logging (Phase 9), and AI chatbot (Phase 12) are explicitly out of scope per spec.md Assumptions. | PASS |
| IV. Department/Branch First-Class | Portal-submitted tickets go through the existing `ticket_service.create_ticket`/`intake_service` path, which already assigns department/branch via the existing default-lookup logic (unchanged); no new entity needs its own department/branch reference (portal account fields live on the already-scoped `Customer`/`Ticket` rows). | PASS |
| V. Layered Code Organization | Backend: `routers/portal.py` → `services/portal_auth_service.py`, `services/csat_service.py` (+ reuse of existing `ticket_service`, `intake_service`, `article_service`, `channel_message_service`) → model field additions on existing `Customer`/`Ticket` + `schemas/portal.py`. Frontend: new `features/portal/` vertical slice with its own `PortalAuthContext`, Tailwind + i18next from the start. | PASS |
| VI. Migration & Adapter Discipline | Schema changes ship via one new Alembic migration; the new `"portal"` channel type implements the shared `ChannelAdapter` interface (`PortalAdapter`) and is registered in `channel_adapters/registry.py`, so the existing agent-reply endpoint keeps working unmodified for portal tickets. | PASS |
| VII. Security Baseline | Portal passwords hashed via the existing `hash_password`/`verify_password` (never logged/stored plaintext); portal JWTs carry a `typ: "customer"` claim so a customer token cannot be replayed against staff-only endpoints (and vice versa) despite sharing one secret; every portal ticket/CSAT endpoint requires `get_current_customer` and checks ticket ownership; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services/volumes/port changes; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/008-customer-portal/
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
│   │   ├── customer.py                  # MODIFIED — portal_password_hash, portal_account_created_at
│   │   └── ticket.py                    # MODIFIED — csat_rating, csat_comment, csat_submitted_at
│   ├── schemas/
│   │   └── portal.py                    # NEW — signup/login, portal ticket, rating schemas
│   ├── routers/
│   │   └── portal.py                    # NEW — auth, tickets, kb, rating; owns get_current_customer
│   ├── services/
│   │   ├── portal_auth_service.py       # NEW — signup (find-or-link Customer), login
│   │   ├── csat_service.py              # NEW — submit_rating, ticket-close hook
│   │   ├── channel_adapters/
│   │   │   ├── portal_adapter.py        # NEW — send()="logged", receive() unused (auth router intake, not webhook)
│   │   │   └── registry.py              # MODIFIED — register "portal": PortalAdapter()
│   │   └── ticket_service.py            # MODIFIED — clear CSAT fields on re-close after a prior rating
│   ├── security/
│   │   └── jwt.py                       # MODIFIED — create_access_token gains an extra-claims param; typ claim
│   └── main.py                          # MODIFIED — register portal router
├── alembic/versions/
│   └── 0008_customer_portal.py          # NEW
└── tests/

frontend/
├── src/
│   ├── features/
│   │   └── portal/                       # NEW
│   │       ├── api.ts
│   │       ├── PortalAuthContext.tsx      # separate from staff AuthContext
│   │       ├── PortalSignUpPage.tsx
│   │       ├── PortalSignInPage.tsx
│   │       ├── PortalLayout.tsx           # nav + sign-out, wraps protected portal routes
│   │       ├── MyTicketsPage.tsx
│   │       ├── SubmitTicketPage.tsx
│   │       ├── PortalTicketDetailPage.tsx # thread view + reply + CSAT prompt
│   │       ├── CsatRatingForm.tsx
│   │       ├── PortalKbListPage.tsx
│   │       └── PortalKbArticlePage.tsx
│   ├── locales/{en,ar}/translation.json  # MODIFIED — add portal.* keys
│   └── app/router.tsx                    # MODIFIED — mount /portal/* routes under PortalAuthContext
```

**Structure Decision**: Extends the existing web-application structure with a `portal` vertical
slice on both sides, following the same routers→services→models/schemas layering and
feature-folder convention (Constitution V). The frontend portal area is deliberately isolated
from the staff app's `AuthContext`/router (separate login, separate token, separate protected
routes) rather than extending the staff context with a role branch, since staff and customer
sessions must never be interchangeable (Constitution VII). No new top-level services in
`docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
