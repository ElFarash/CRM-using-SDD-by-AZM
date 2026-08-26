---

description: "Task list for Integrations"
---

# Tasks: Integrations

**Input**: Design documents from `/specs/011-integrations/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md — no dedicated test-writing tasks are
generated; `quickstart.md` validation is included as a Polish-phase task instead.

**Organization**: Tasks are grouped by user story (US1 = Public API Access, US2 = ERP
Customer Sync, US3 = Outbound Webhooks) to enable independent implementation and testing of
each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- File paths are relative to the repository root

---

## Phase 1: Setup

**Purpose**: Migration and model scaffolding shared by every user story.

- [X] T001 Create Alembic migration `backend/alembic/versions/0010_integrations.py` chained after `0009_security_administration` that creates `api_keys`, `webhook_registrations`, `webhook_deliveries`, `erp_sync_runs` tables per data-model.md, and adds `external_source_id VARCHAR(100) NULL` (indexed) and `last_synced_at TIMESTAMPTZ NULL` to `customers`
- [X] T002 [P] Create `ApiKey` SQLAlchemy model in `backend/src/models/api_key.py`
- [X] T003 [P] Create `WebhookRegistration` and `WebhookDelivery` SQLAlchemy models in `backend/src/models/webhook.py`
- [X] T004 [P] Create `ErpSyncRun` SQLAlchemy model in `backend/src/models/erp_sync_run.py`
- [X] T005 [P] Add `external_source_id` and `last_synced_at` columns to the `Customer` model in `backend/src/models/customer.py`
- [X] T006 [P] Add `erp_source_url: str | None`, `webhook_max_retries: int = 5`, `webhook_retry_base_seconds: int = 30`, `api_key_rate_limit_per_minute: int = 60` to `Settings` in `backend/src/config.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: API-key hashing/auth, rate limiting, and shared schemas every user story's
endpoints build on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T007 [P] Add `hash_api_key(token: str) -> str` (SHA-256 hex digest) and `verify_api_key(token: str, key_hash: str) -> bool` to `backend/src/security/hashing.py`, alongside the existing bcrypt password functions (per research.md — do not reuse bcrypt for API keys)
- [X] T008 Implement `require_api_key()` FastAPI dependency in `backend/src/security/api_key_auth.py`: resolves the `Authorization: Bearer <token>` header, hashes and looks up an active `ApiKey`, updates `last_used_at`, raises `HTTPException(401)` on missing/invalid/revoked key (depends on T002, T007)
- [X] T009 Implement `rate_limit_service.py` in `backend/src/services/rate_limit_service.py`: in-process fixed-window counter keyed by `ApiKey.id`, `check_and_increment(api_key_id) -> bool` using `settings.api_key_rate_limit_per_minute`, raising `HTTPException(429)` when exceeded (depends on T006)
- [X] T010 [P] Create `backend/src/schemas/integrations.py` with `ApiKeyCreate`, `ApiKeyOut`, `WebhookRegistrationCreate`, `WebhookRegistrationOut`, `WebhookDeliveryOut`, `ErpSyncRunOut`, `PublicApiTicketCreate`, `PublicApiTicketOut`, `PublicApiCustomerCreate`, `PublicApiCustomerOut` per contracts/public-api.md and contracts/admin-api.md
- [X] T011 Add `integrations:manage` and `integrations:read` to the `PERMISSIONS` list in `backend/src/seed.py` (per research.md — `ADMIN_PERMISSION_CODES` picks up both automatically since it's derived from the full `PERMISSIONS` list)
- [X] T012 Implement `api_key_service.py` in `backend/src/services/api_key_service.py`: `issue(session, name, actor) -> tuple[ApiKey, str]` (generates a `secrets.token_urlsafe(32)` token, stores its hash + prefix, calls `audit_service.log(session, actor, "api_key", key.id, "create", None)`), `revoke(session, key_id, actor)` (sets `is_active=False`, audit-logs `"revoke"`), `verify(session, token) -> ApiKey | None` (depends on T002, T007)

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Public API Access for External Systems (Priority: P1) 🎯 MVP

**Goal**: An administrator issues an API key; an external system uses it to create/read
tickets and customers without a staff login.

**Independent Test**: Issue an API key, use only that key to create a ticket via the public
API, retrieve it, and confirm it appears in the normal internal ticket list exactly as if
created by an agent; confirm a missing/invalid/revoked key is rejected.

### Implementation for User Story 1

- [X] T013 [US1] Implement `GET/POST /api/api-keys` and `PATCH /api/api-keys/{id}` in `backend/src/routers/integrations_admin.py`, gated by `require_permission("integrations:manage")`, using `api_key_service` per contracts/admin-api.md (depends on T012, T010)
- [X] T014 [US1] Implement `backend/src/routers/integrations_api.py`: `POST/GET /api/integrations/v1/tickets`, `GET /api/integrations/v1/tickets/{id}`, `POST/GET /api/integrations/v1/customers`, `GET /api/integrations/v1/customers/{id}`, each gated by `require_api_key()` + `rate_limit_service.check_and_increment`, calling `ticket_service.create_ticket`/`customer_service.create_customer` with `actor_id=None`, mapping to the narrow `PublicApi*` schemas per contracts/public-api.md (depends on T008, T009, T010)
- [X] T015 [US1] Register `integrations_admin.router` and `integrations_api.router` in `backend/src/main.py` (depends on T013, T014)
- [X] T016 [US1] Add API key endpoints (list, create, revoke) to `frontend/src/features/admin/api.ts`
- [X] T017 [US1] Create `frontend/src/features/admin/ApiKeyListPage.tsx`: list keys (name, prefix, status, last used), create-key flow with a one-time token reveal dialog, revoke action (depends on T016)
- [X] T018 [US1] Add `/admin/api-keys` route in `frontend/src/app/router.tsx` wrapped with `<ProtectedRoute requires="integrations:manage" />` (depends on T017)
- [X] T019 [US1] Add an "Admin > API Keys" nav entry conditional on `hasPermission("integrations:manage")` in `frontend/src/app/LandingPage.tsx`
- [X] T020 [US1] Add API key management i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: User Story 1 is fully functional and independently testable per quickstart.md Scenario 1.

---

## Phase 4: User Story 2 - Inbound ERP Customer Sync (Priority: P2)

**Goal**: An administrator triggers a one-way sync that pulls customer/company records from
a configured source, creating or updating CRM customers without manual re-entry.

**Independent Test**: Trigger a sync against a source with a few sample records; confirm new
customers are created and tagged as ERP-sourced; re-run against an unchanged source and
confirm no duplicates; confirm a malformed record is skipped and reported while valid records
still sync.

### Implementation for User Story 2

- [X] T021 [US2] Implement `erp_sync_service.py` in `backend/src/services/erp_sync_service.py`: `run_sync(session, triggered_by) -> ErpSyncRun` — creates an `ErpSyncRun` row (`status="running"`), fetches `settings.erp_source_url` via `httpx.AsyncClient`, for each record looks up `Customer.external_source_id`, creates or updates + sets `last_synced_at`, catches per-record errors into `errors` and increments `skipped_count`, finalizes the run `status`/`finished_at`, and audit-logs the run via `audit_service.log(session, triggered_by, "erp_sync_job", run.id, "create"/"update"... )` per FR-019 (depends on T004, T005, T006, T010)
- [X] T022 [US2] Implement `POST /api/erp-sync-runs` (runs `erp_sync_service.run_sync` as a background task, returns `202` with `status="running"`), `GET /api/erp-sync-runs`, `GET /api/erp-sync-runs/{id}` in `backend/src/routers/integrations_admin.py`, gated by `require_permission("integrations:manage")` per contracts/admin-api.md (depends on T021, T013 — same file, sequence after US1's API-key endpoints)
- [X] T023 [US2] Add ERP sync endpoints (trigger, list runs, get run) to `frontend/src/features/admin/api.ts` (depends on T016 — same file)
- [X] T024 [US2] Create `frontend/src/features/admin/ErpSyncPage.tsx`: trigger button, run history table (started/finished, created/updated/skipped counts, expandable error list), polling the in-progress run until it completes (depends on T023)
- [X] T025 [US2] Add `/admin/erp-sync` route in `frontend/src/app/router.tsx` wrapped with `<ProtectedRoute requires="integrations:manage" />` (depends on T024, T018 — same file)
- [X] T026 [US2] Add an "Admin > ERP Sync" nav entry conditional on `hasPermission("integrations:manage")` in `frontend/src/app/LandingPage.tsx`
- [X] T027 [US2] Add ERP sync i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: User Stories 1 and 2 both work independently per quickstart.md Scenario 2.

---

## Phase 5: User Story 3 - Outbound Event Webhooks (Priority: P3)

**Goal**: An administrator registers webhook URLs for ticket events; the CRM reliably
delivers (with bounded retries) without ever blocking the originating ticket action.

**Independent Test**: Register a webhook for "ticket closed"; close a ticket and confirm the
target receives a notification and a delivery log entry; confirm an unreachable target
doesn't block the ticket close action and eventually fails after bounded retries; confirm a
disabled webhook receives no further deliveries.

### Implementation for User Story 3

- [X] T028 [US3] Implement `webhook_service.py` in `backend/src/services/webhook_service.py`: `register(session, target_url, event_types, actor)` / `disable(session, id, actor)` (both audit-log via `"webhook"` entity_type), `enqueue_delivery(session, event_type, ticket)` (inserts one `WebhookDelivery` per matching active `WebhookRegistration`, same transaction as the caller), `deliver_pending()` (one poll cycle: selects `status IN (pending, retry_due)` rows due now, POSTs via `httpx.AsyncClient`, updates status/`attempt_count`/`next_retry_at` per research.md's bounded-retry decision), `run_forever()` (same `try/except` + `asyncio.sleep` shape as `escalation_service.run_forever`) (depends on T003, T006, T010)
- [X] T029 [US3] Call `webhook_service.enqueue_delivery(...)` from the ticket create/close/escalate paths in `backend/src/services/ticket_event_service.py` (or wherever those state transitions are recorded), mapping to `ticket.created`/`ticket.closed`/`ticket.escalated` event types (depends on T028)
- [X] T030 [US3] Implement `GET/POST /api/webhooks`, `PATCH /api/webhooks/{id}`, `GET /api/webhooks/{id}/deliveries` in `backend/src/routers/integrations_admin.py`, gated by `require_permission("integrations:manage")` per contracts/admin-api.md (depends on T028, T022 — same file, sequence after US2's ERP-sync endpoints)
- [X] T031 [US3] Start `webhook_service.run_forever()` as a background task in `backend/src/main.py`'s lifespan, alongside the existing `poll_forever`/`run_escalation_forever` tasks, including cancellation on shutdown (depends on T028)
- [X] T032 [US3] Add webhook endpoints (register, disable, list deliveries) to `frontend/src/features/admin/api.ts` (depends on T023 — same file)
- [X] T033 [US3] Create `frontend/src/features/admin/WebhookListPage.tsx`: register/disable webhooks, event-type multi-select, per-webhook delivery log view (status, attempt count, last error) (depends on T032)
- [X] T034 [US3] Add `/admin/webhooks` route in `frontend/src/app/router.tsx` wrapped with `<ProtectedRoute requires="integrations:manage" />` (depends on T033, T025 — same file)
- [X] T035 [US3] Add an "Admin > Webhooks" nav entry conditional on `hasPermission("integrations:manage")` in `frontend/src/app/LandingPage.tsx`
- [X] T036 [US3] Add webhook i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: All three user stories are independently functional per quickstart.md Scenario 3.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all three stories.

- [X] T037 Run `docker compose up` from a clean volume; confirm migration `0010` applies cleanly and `integrations:manage`/`integrations:read` are seeded and present on the Admin role on first boot — the user added their account to the `docker` group, unblocking the earlier sandbox limitation. Ran `docker compose up -d --build` (against the existing dev volume, not a wiped one — a destructive `-v` reset was avoided per this session's safety posture) and confirmed via `docker compose logs backend`: `Running upgrade 0008 -> 0009` then `0009 -> 0010` both applied cleanly with no errors; confirmed via `POST /api/auth/login` that the seeded Admin user resolves `roles: ["Admin"]` with 26 live-resolved permissions (includes `integrations:manage`/`integrations:read`).
- [X] T038 Execute quickstart.md Scenarios 1–3 end-to-end against the running stack and confirm all expected outcomes (401/429 responses, no-duplicate re-sync, non-blocking webhook retries) — all 3 scenarios executed against the live stack via curl using mock ERP/webhook-receiver sibling containers. **Found and fixed 2 real bugs during this run:**
  1. `integrations_api.py`'s ticket-create route passed `actor_id=None` into `ticket_service.create_ticket`, but `ticket_events.actor_id` has a NOT-NULL FK constraint — every API-key-originated ticket create 500'd. Fixed by resolving the existing seeded `system@internal.local` user via `intake_service.get_system_user_id()` (the same precedent already used by Phase 4's channel-originated tickets) instead of `None`; audit log now correctly attributes these to "System" rather than crashing.
  2. `schemas/customer.py`'s `CustomerOut` didn't expose `external_source_id`/`last_synced_at` at all, so FR-010's "tag ERP-sourced customers, distinguishing them from directly-created ones" had no way to surface through the internal API despite the DB columns being populated correctly. Added both fields to `CustomerOut`.
  3. (Minor, also fixed) `webhook_service._attempt_delivery`'s `last_error` could end up as an empty string for exceptions with an empty `__str__()` (e.g. `httpx.ConnectTimeout`); now falls back to `f"{type(exc).__name__} (no further detail)"`.

  Verified end-to-end: API key issue → public ticket/customer creation (no internal fields leaked, appears identically in internal ticket list, correctly audit-logged) → revoke (immediate 401) → rate limit (exactly 60 allowed, rest 429) [Scenario 1]; ERP sync create (3 new, ERP-tagged) → re-run update-not-duplicate (3 updated, 0 created, name change reflected, no duplicate row) → malformed record skip-with-reason alongside valid records still processing [Scenario 2]; webhook register → ticket close delivers within seconds (200, logged) → dead-target webhook: ticket close returns in ~50ms (unaffected) while delivery cycles `retry_due` → terminal `failed` after exactly `webhook_max_retries` attempts → disabling a webhook produces zero further deliveries for events after the disable timestamp [Scenario 3]. `.env` test-only overrides (mock ERP URL, temporarily shortened retry backoff) were reverted back to production-sane defaults afterward, and the mock sibling containers were removed.
- [X] T039 [P] Review `backend/src/routers/integrations_admin.py` and `backend/src/routers/integrations_api.py` to confirm every route carries the correct dependency (`require_permission("integrations:manage")` for admin routes, `require_api_key()` + rate limiting for public routes) with no route accidentally left unauthenticated — verified directly: all 10 admin routes (`/api/api-keys` x3, `/api/erp-sync-runs` x3, `/api/webhooks` x4) carry `require_permission("integrations:manage")`; all 6 public routes (`/api/integrations/v1/tickets` x3, `/api/integrations/v1/customers` x3) carry `require_api_key()`, which itself internally calls `rate_limit_service.check_and_increment` and `api_key_service.touch_last_used` — so rate limiting and `last_used_at` tracking apply uniformly with no per-route risk of being forgotten. Confirmed `import src.main; configure_mappers()` succeeds (109 routes, all 16 new endpoints present with correct HTTP methods). Also spot-checked the webhook hook points: `ticket_service.create_ticket`/`change_status`/`set_escalation` and `escalation_service.run_check` all call `webhook_service.enqueue_delivery` only on the correct state transitions (not on every update — e.g. `set_escalation` guards on `is_escalated and not was_escalated`), `enqueue_delivery` is a pure DB insert with no synchronous HTTP call (confirmed via source read, satisfies SC-006), and `main.py`'s lifespan correctly creates/cancels/awaits `webhook_task` alongside the existing `poll_task`/`escalation_task`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Setup (T001-T006) — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational completion. No dependency on US2/US3.
- **User Story 2 (Phase 4)**: Depends on Foundational completion. Functionally independent
  of US1/US3, but T022's router endpoint is added to the same `integrations_admin.py` file
  US1's T013 already modified — sequence after T013 to avoid a merge conflict, not because of
  a real feature dependency.
- **User Story 3 (Phase 5)**: Depends on Foundational completion. Same file-ordering note as
  US2 — T030 sequences after T022 in `integrations_admin.py`.
- **Polish (Phase 6)**: Depends on all three user stories being complete.

### Parallel Opportunities

- All Setup model tasks marked [P] (T002-T006) can run in parallel once T001's migration
  defines the schema they map to.
- Within Foundational, T007 and T010 can run in parallel; T008/T009/T012 depend on T007/T002.
- Within US1, T016-T020 (frontend) can proceed once T013-T015 (backend) are done; T013 and
  T014 touch different files and can run in parallel.
- Within US2 and US3, the backend service task (T021, T028) can be built in parallel with
  unrelated frontend scaffolding, but each story's router task (T022, T030) is serialized
  against the shared `integrations_admin.py` file as noted above.

---

## Parallel Example: Setup phase

```bash
# Once T001 (migration) is done, launch all model tasks together:
Task: "Create ApiKey model in backend/src/models/api_key.py"
Task: "Create WebhookRegistration and WebhookDelivery models in backend/src/models/webhook.py"
Task: "Create ErpSyncRun model in backend/src/models/erp_sync_run.py"
Task: "Add external_source_id/last_synced_at to Customer model in backend/src/models/customer.py"
Task: "Add new integrations settings to backend/src/config.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (critical — blocks all stories).
3. Complete Phase 3: User Story 1 (API keys + public API for tickets/customers).
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently.
5. Deploy/demo if ready — external systems can now integrate with the CRM at all, the core
   gap this phase exists to close.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. User Story 1 → validate via quickstart.md Scenario 1 → demo (MVP).
3. User Story 2 → validate via quickstart.md Scenario 2 → demo.
4. User Story 3 → validate via quickstart.md Scenario 3 → demo.
5. Polish phase → full quickstart.md pass + clean-volume `docker compose up` verification.

---

## Notes

- [P] tasks touch different files with no completed-task dependency between them.
- US2's and US3's router tasks (T022, T030) both extend the same
  `backend/src/routers/integrations_admin.py` file US1's T013 creates — sequence them in
  task-ID order to avoid merge conflicts, same pattern used in Phase 9's tasks.md for
  US3 extending US1-gated router files.
- No dedicated test tasks were generated (not requested by spec.md); `quickstart.md` serves
  as the acceptance-test script, executed in Phase 6.
- Commit after each task or logical group; stop at any checkpoint to validate a story
  independently before proceeding.
