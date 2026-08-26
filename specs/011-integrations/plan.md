# Implementation Plan: Integrations

**Branch**: `011-integrations` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-integrations/spec.md`

## Summary

Give external systems three ways to interact with the CRM without a staff login: (1) an
API-key-authenticated public API for creating/reading tickets and customers, reusing the
existing `ticket_service.create_ticket`/`customer_service.create_customer` write paths so
external and internal creation stay behaviorally identical; (2) a manually-triggered,
idempotent ERP customer sync job that pulls from a configurable mock source and
upserts `Customer` rows via a new `external_source_id`/`last_synced_at` linkage; (3) an
outbound webhook framework that fires on `ticket.created`/`ticket.closed`/`ticket.escalated`
and retries a bounded number of times on failure, modeled as its own `WebhookDelivery`
row so retries survive a process restart (this codebase's existing background jobs —
`escalation_service.run_forever`, `email_service.poll_forever` — are in-memory poll loops
with no delivery-state table, which is insufficient for "retry up to N times with visible
per-attempt history," so this phase introduces that pattern fresh rather than reusing theirs
directly, while still following their `run_once()` + `run_forever()` + try/except + sleep
shape). All three surfaces are gated by a new `integrations:manage` permission (API key
issuance, webhook registration, ERP sync triggering) built on the existing RBAC framework
from Phase 9, and every management action is written to the existing audit log using new,
unconstrained `entity_type` values (`api_key`, `webhook`, `erp_sync_job`) — no schema change
needed there since `entity_type` is a free `String(50)`.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–9 stack only — FastAPI async, SQLAlchemy 2.0
async, PostgreSQL, Alembic, `httpx` (already a transitive dependency via `httpx.AsyncClient`
used in backend tests per prior phases' conventions — reused here for outbound webhook HTTP
calls and the mock ERP HTTP pull, so no new HTTP client library is introduced), React + Vite
+ Tailwind + react-i18next + React Query. No new backend or frontend dependency.

**Storage**: PostgreSQL. New tables: `api_keys`, `webhook_registrations`,
`webhook_deliveries`, `erp_sync_runs`. Altered table: `customers` gains
`external_source_id` (nullable string) and `last_synced_at` (nullable timestamp) to link a
CRM customer to its ERP source record and detect create-vs-update on re-sync.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library
(frontend) — unchanged. The mock ERP source and outbound webhook target are exercised in
tests via a local `httpx` mock/stub server, not a real third-party endpoint.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes. Webhook delivery and ERP sync
both run as additional `asyncio` background tasks inside the existing `backend` container's
process, alongside `poll_forever`/`run_escalation_forever` — no new worker container.

**Project Type**: Web application (frontend + backend) — extends `backend/` with a new
`integrations` vertical (models/services/routers) and `frontend/` with new pages under the
existing `features/admin/` area (alongside Phase 9's role/audit-log admin pages).

**Performance Goals**: Public API endpoints match existing internal endpoint latency (same
service-layer calls, no added overhead beyond one API-key lookup); webhook delivery attempts
happen asynchronously off the request path that triggered the event, so a slow/unreachable
webhook target adds zero latency to the ticket action itself (SC-006). ERP sync is a manual,
bounded batch operation at POC scale (tens to low hundreds of source records), not a
continuous stream.

**Constraints**: Async-only FastAPI routes (Constitution I); layered
routers→services→models/schemas structure, feature-folder + Tailwind + i18next on the
frontend (Constitution V); every schema change ships as an Alembic migration (Constitution
VI); the new API-key auth path is a distinct, additive authentication mechanism alongside
existing JWT auth — it does not replace or weaken JWT auth for staff users, and API keys are
stored only as a salted hash (never reusable plaintext) per Constitution VII's no-plaintext-
secrets rule; every integrations management action (API key issue/revoke, webhook
create/disable, ERP sync trigger) is permission-gated (`integrations:manage`) and
audit-logged, consistent with Phase 9's RBAC/audit baseline now in place; no
`docker-compose.yml` topology or port changes (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users, POC-scale data volume as prior
phases, plus a small number of external API-key-holding integrations (not a high-throughput
public API product). Per spec.md Assumptions, this phase does **not** cover hardening the
stubbed Email/SMS/WhatsApp channel adapters into real provider connections (deferred,
provider not yet chosen) — no changes to `backend/src/services/channel_adapters/` in this
plan.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | No new dependency — API-key hashing uses the same `passlib`/hashlib primitives already available, HTTP calls use `httpx` (already present), background jobs use the existing `asyncio` task pattern. | PASS |
| II. POC-First | ERP sync is a manual-trigger, single-source, full-batch pull (no incremental/streaming sync, no configurable field-mapping UI); webhook retry is a small fixed attempt count with linear/fixed backoff (no dead-letter queue, no per-webhook custom retry policy); rate limiting is a simple fixed per-key counter (no tiered plans) — matches spec.md's explicitly-scoped defaults, nothing gold-plated. | PASS |
| III. Strict Phased Development | This is Phase 10 per PLAN.md; it builds only what spec.md's three user stories ask for and explicitly excludes hardening the Phase 4 channel-adapter stubs (that remains stubbed, per spec.md Assumptions) and does not pull forward Phase 11 branding/multi-tenant UI work. | PASS |
| IV. Department/Branch First-Class | ERP-synced customers still populate `department_id`/`branch_id` when the source data provides a mapping (or leave them null, matching existing optional-FK behavior for manually created customers) — no new entity introduced by this phase bypasses the existing department/branch scoping already on `Customer`/`Ticket`. | PASS |
| V. Layered Code Organization | Backend: `models/api_key.py`, `models/webhook.py`, `models/erp_sync_run.py` → `services/api_key_service.py`, `services/webhook_service.py`, `services/erp_sync_service.py` → `routers/integrations_api.py` (external-facing, API-key auth), `routers/integrations_admin.py` (internal-facing, JWT+RBAC) → `schemas/integrations.py`. Frontend: new pages under existing `features/admin/` (`ApiKeyListPage.tsx`, `WebhookListPage.tsx`, `ErpSyncPage.tsx`), matching Phase 9's precedent of admin capability living in one feature folder. | PASS |
| VI. Migration & Adapter Discipline | One new migration, `0010_integrations.py`, covers all four new tables plus the two new `customers` columns. This phase does not touch the channel-adapter interface (explicitly deferred, per spec.md Assumptions) — no adapter discipline concerns apply here since no new channel adapter is added. | PASS |
| VII. Security Baseline | API keys are stored as a one-way hash only, generated key shown once (FR-001/FR-002); no secrets in source, `.env`-sourced ERP endpoint config; every integrations management action is RBAC-gated and audit-logged (FR-018/FR-019), extending rather than bypassing Phase 9's baseline. | PASS |
| VIII. Full Containerization | No new services/containers — webhook delivery and ERP sync run as additional background tasks in the existing `backend` container process, following the `poll_forever`/`run_escalation_forever` precedent; no port/topology changes; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/011-integrations/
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
│   └── 0010_integrations.py              # NEW — api_keys, webhook_registrations,
│                                          #       webhook_deliveries, erp_sync_runs;
│                                          #       external_source_id + last_synced_at
│                                          #       on customers
├── src/
│   ├── models/
│   │   ├── api_key.py                    # NEW — ApiKey
│   │   ├── webhook.py                    # NEW — WebhookRegistration, WebhookDelivery
│   │   ├── erp_sync_run.py               # NEW — ErpSyncRun
│   │   └── customer.py                   # MODIFIED — external_source_id, last_synced_at
│   ├── schemas/
│   │   └── integrations.py               # NEW — ApiKeyCreate/Out, WebhookCreate/Out,
│   │                                      #       ErpSyncRunOut, plus the external-facing
│   │                                      #       PublicApiTicketCreate/PublicApiCustomerCreate
│   │                                      #       (deliberately narrower than internal
│   │                                      #       TicketCreate/CustomerCreate — no internal-
│   │                                      #       only fields exposed, per FR-005/spec.md AS5)
│   ├── security/
│   │   ├── hashing.py                    # MODIFIED — hash_api_key/verify_api_key (SHA-256,
│   │                                      #            not bcrypt — see research.md)
│   │   └── api_key_auth.py               # NEW — require_api_key() FastAPI dependency,
│   │                                      #        resolves ApiKey from Authorization header,
│   │                                      #        rejects missing/invalid/revoked (FR-004)
│   ├── services/
│   │   ├── api_key_service.py            # NEW — issue, revoke, verify, touch last_used_at
│   │   ├── rate_limit_service.py         # NEW — simple fixed-window per-key counter (FR-006)
│   │   ├── webhook_service.py            # NEW — register/disable, enqueue_delivery,
│   │   │                                 #        deliver_pending (run_once), run_forever
│   │   ├── erp_sync_service.py           # NEW — run_sync (manual trigger), upsert_customer
│   │   └── ticket_event_service.py       # MODIFIED — hook point that calls
│   │                                      #            webhook_service.enqueue_delivery on
│   │                                      #            ticket create/close/escalate events
│   ├── routers/
│   │   ├── integrations_api.py           # NEW — /api/integrations/v1/tickets,
│   │   │                                 #        /api/integrations/v1/customers
│   │   │                                 #        (API-key auth, external-facing)
│   │   └── integrations_admin.py         # NEW — /api/api-keys, /api/webhooks,
│   │                                      #        /api/erp-sync-runs (JWT + RBAC,
│   │                                      #        internal admin-facing)
│   ├── config.py                          # MODIFIED — erp_source_url, webhook_max_retries,
│   │                                      #            webhook_retry_base_seconds,
│   │                                      #            api_key_rate_limit_per_minute
│   ├── seed.py                            # MODIFIED — add integrations:manage,
│   │                                      #            integrations:read permission codes;
│   │                                      #            Admin role gains both
│   └── main.py                            # MODIFIED — register integrations_api.py,
│                                          #            integrations_admin.py routers;
│                                          #            start webhook_service.run_forever()
│                                          #            in lifespan alongside existing tasks
└── tests/

frontend/
├── src/
│   ├── features/
│   │   └── admin/                        # EXISTING (Phase 9) — extended, not duplicated
│   │       ├── api.ts                    # MODIFIED — add integrations endpoints
│   │       ├── ApiKeyListPage.tsx        # NEW — issue/revoke API keys, one-time reveal
│   │       ├── WebhookListPage.tsx       # NEW — register/disable webhooks, delivery log view
│   │       └── ErpSyncPage.tsx           # NEW — trigger a sync run, view run history
│   ├── locales/{en,ar}/translation.json  # MODIFIED — add integrations admin keys
│   └── app/
│       ├── router.tsx                    # MODIFIED — add /admin/api-keys, /admin/webhooks,
│       │                                 #            /admin/erp-sync routes, each wrapped
│       │                                 #            in <ProtectedRoute requires="integrations:manage" />
│       └── LandingPage.tsx               # MODIFIED — nav entries conditional on permission
```

**Structure Decision**: Extends the existing web-application structure with a backend
`integrations` vertical (new models/services/two routers — one external-facing with a new
API-key auth mechanism, one internal-facing reusing the existing JWT+RBAC pattern from Phase
9) and new pages under the frontend's existing `features/admin/` area, matching Phase 9's
precedent rather than inventing a parallel admin-feature structure. No new top-level services
in `docker-compose.yml`; new background work runs inside the existing `backend` process.

## Complexity Tracking

*No constitution violations — table not needed.*
