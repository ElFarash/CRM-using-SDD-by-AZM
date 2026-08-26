# Phase 0 Research: Integrations

No `NEEDS CLARIFICATION` markers remain in the Technical Context. The items below resolve
design questions raised by spec.md and by how this codebase already does similar things
(background jobs, hashing, RBAC, audit logging — per the Explore report from Phase 9 and a
fresh sweep for this phase).

## Decision: API key hashing — SHA-256, not bcrypt

**Rationale**: This codebase's existing `hash_password`/`verify_password`
(`backend/src/security/hashing.py`) use bcrypt via passlib, appropriate for short,
human-chosen passwords. API keys are long, high-entropy, randomly generated tokens (not
user-chosen), and bcrypt silently truncates input beyond ~72 bytes — a real risk for a
generated key of typical length (32+ random bytes, often hex/base64-encoded to 40-64+
characters). A plain `hashlib.sha256(key).hexdigest()` has no such truncation risk, is the
conventional approach for verifying high-entropy API keys (unlike passwords, they don't need
salting-per-attempt slowdown since they aren't guessable via dictionary attack), and avoids
introducing a second bcrypt cost-factor tuning concern. New `hash_api_key`/`verify_api_key`
functions are added alongside (not replacing) the existing password functions in
`hashing.py`.

**Alternatives considered**:
- Reuse bcrypt for API keys — rejected due to the 72-byte truncation risk.
- HMAC with a server-side secret — rejected as unnecessary complexity; a plain SHA-256 hash
  of a high-entropy random key is standard practice (e.g. GitHub, Stripe API key patterns)
  and doesn't require managing an additional HMAC secret.

## Decision: API key presentation — random token shown once, only a hash persisted

**Rationale**: FR-001/FR-002 require showing the key in full only at creation and never
exposing the reusable plaintext again. Generate a cryptographically random 32-byte token
(`secrets.token_urlsafe(32)`), return it once in the creation response, and persist only
`sha256(token)` plus a short, non-secret prefix (e.g. first 8 chars) for display in the key
list ("key ending in ...", a common UX pattern) so admins can distinguish keys in the list
without re-exposing the secret.

**Alternatives considered**:
- Store the plaintext key encrypted (reversible) — rejected, directly contradicts
  FR-001/FR-002 and Constitution VII's no-plaintext-secrets baseline; a hash is sufficient
  since the CRM never needs to redisplay the key, only verify a presented one.

## Decision: API-key auth is a separate FastAPI dependency, sibling to JWT auth — not merged into `get_current_user`

**Rationale**: `get_current_user` (in `routers/auth.py`) resolves a `User` from a JWT and is
used everywhere internal staff-facing routes are protected, including by
`require_permission`. External systems authenticate as *systems*, not as a `User` (per
spec.md Assumptions — "one key per integration/system, not per person"), so a new
`require_api_key()` dependency in `security/api_key_auth.py` resolves an `ApiKey` row
instead, independently of the `User`/RBAC model. The new `routers/integrations_api.py`
endpoints depend on `require_api_key()`, not `get_current_user`/`require_permission` — they
are a wholly separate authentication surface, while `routers/integrations_admin.py` (API key
*management*, webhook *registration*, ERP sync *triggering*) stays on the existing
JWT + `require_permission("integrations:manage")` pattern since those actions are performed
by logged-in staff, not external systems.

**Alternatives considered**:
- Issue a JWT to external systems instead of a raw API key — rejected, adds token refresh/
  expiry complexity for machine-to-machine use where a long-lived revocable key is simpler
  and more conventional (and matches FR-001's "generate a named API key," not "issue a
  service-account login").
- Extend `get_current_user` to also accept API keys and synthesize a pseudo-`User` —
  rejected, would blur RBAC's user/role model (which fields would a synthetic user's roles
  resolve to?) for no real benefit; keeping the two authentication paths structurally
  separate is simpler and matches FR-007's need to attribute actions to the *key*, not a user.

## Decision: Public API request/response schemas are new, narrower schemas — not the internal `TicketCreate`/`CustomerCreate` reused directly

**Rationale**: Spec.md Acceptance Scenario 5 (User Story 1) requires that external list/read
responses omit internal-only fields. While the *service-layer* calls
(`ticket_service.create_ticket`, `customer_service.create_customer`) are reused as-is (so
external and internal creation behave identically), a new `schemas/integrations.py` defines
`PublicApiTicketCreate`/`PublicApiTicketOut`/`PublicApiCustomerCreate`/`PublicApiCustomerOut`
as thin, explicit subsets — e.g. no `assignee_id` on create (external systems don't pick an
internal agent), no internal audit/role fields on read. This costs a small amount of schema
duplication but keeps the external contract stable and minimal even as internal schemas
evolve — consistent with not exposing internal-only fields (FR-005 acceptance criteria).

**Alternatives considered**:
- Reuse `TicketOut`/`CustomerOut` directly for external responses — rejected, couples the
  external contract to internal schema evolution and risks leaking a field added for
  internal UI needs (e.g. a future internal-only flag) to external consumers without a
  deliberate decision each time.

## Decision: Rate limiting — in-process fixed-window counter per API key, not a new external dependency

**Rationale**: FR-006 requires a per-key limit with a clear rejection response. At this
project's POC scale (Constitution II, low tens of concurrent users/integrations), an
in-memory fixed-window counter (reset every 60 seconds, configurable count via
`settings.api_key_rate_limit_per_minute`) inside `rate_limit_service.py`, checked in the
`require_api_key()` dependency, is sufficient — no Redis or external rate-limiting service is
introduced (would be a new infrastructure dependency the constitution's fixed stack doesn't
include). A single-process assumption is acceptable since this backend runs as one container
process per `docker-compose.yml` (no horizontal scaling in this phase).

**Alternatives considered**:
- Redis-backed sliding-window rate limiter — rejected as disproportionate infrastructure for
  POC scale and outside the fixed technology stack (Constitution I); revisit if/when the
  backend is horizontally scaled.

## Decision: ERP sync — manual-trigger, full-batch pull against a configurable mock HTTP source, upsert by `external_source_id`

**Rationale**: Spec.md Assumptions are explicit that this phase builds the sync mechanism
and a mock/example source, not a named vendor's connector (the real ERP is undecided).
`erp_sync_service.run_sync(session)` makes one `httpx` GET against
`settings.erp_source_url` (a mock endpoint returning a JSON array of customer-like records
for local dev/demo), and for each record: look up `Customer.external_source_id == record.id`;
if found, update mapped fields and `last_synced_at` (ERP overwrites, per spec.md's documented
conflict-resolution assumption); if not found, create a new `Customer` with
`external_source_id` set. Each run is recorded as one `ErpSyncRun` row with counts and a
JSON list of skipped-record errors (FR-011). No incremental/delta sync, no scheduling — a
manual `POST /api/erp-sync-runs` trigger only, matching FR-008's "manually trigger."

**Alternatives considered**:
- Scheduled/continuous background polling for ERP sync (like `email_service.poll_forever`)
  — rejected, spec.md FR-008 explicitly says "manually trigger," and continuous polling
  against an undetermined future ERP system would be premature (Constitution II).
- Real-time webhook-driven sync (ERP pushes changes to the CRM) — rejected, out of scope;
  this phase's ERP integration is one-way pull, matching PLAN.md's Phase 10 description
  ("simple one-way sync stub").

## Decision: Webhook delivery — persisted `WebhookDelivery` rows + a `run_forever` background dispatcher, not a synchronous call from the ticket-mutation request path

**Rationale**: SC-006 requires a slow/unreachable webhook target to never block or fail the
originating ticket action. Firing the HTTP call synchronously inside the same request that
closes/escalates/creates a ticket would violate this directly (a hung external URL would
hang the agent's UI action). Instead, ticket lifecycle hooks (in `ticket_event_service.py`,
which already fires on every ticket state change) call
`webhook_service.enqueue_delivery(session, event_type, ticket)`, which inserts one
`WebhookDelivery` row per matching active `WebhookRegistration` with status `pending` — fast,
synchronous, in the same transaction as the ticket change. A separate background task,
`webhook_service.run_forever()` (started in `main.py`'s lifespan, same shape as
`escalation_service.run_forever`), polls for `pending`/`retry_due` deliveries every few
seconds, attempts the HTTP POST via `httpx.AsyncClient`, and updates the row's status
(`delivered`/`failed`/`retry_due` with an incremented `retry_count` and `next_retry_at`) —
capped at `settings.webhook_max_retries` (default 5) attempts with a fixed backoff multiplier
(`settings.webhook_retry_base_seconds`, e.g. 30s, 60s, 120s, ...), after which the delivery is
marked permanently `failed` and no longer retried (FR-015).

**Alternatives considered**:
- Fire-and-forget `asyncio.create_task()` per event with no persisted delivery record —
  rejected, doesn't survive a process restart mid-retry and gives no queryable delivery log
  (violates FR-016's "record a delivery log for every attempt" if the process dies between
  attempts).
- A generic task queue (Celery/RQ) — rejected, explicitly named in PLAN.md's own
  cross-cutting decisions as something to revisit "only if needed," and this phase's volume
  (a handful of webhook targets, POC-scale ticket event rate) doesn't need it; the existing
  in-process `asyncio` loop pattern this codebase already uses twice (escalation, email) is
  the simpler, consistent choice (Constitution I/II).

## Decision: New permission codes — `integrations:manage`, `integrations:read`, added to the existing seeded permission list

**Rationale**: Consistent with Phase 9's RBAC model (research.md's permission-granularity
decision from that phase): one coarse pair covering all of this phase's admin actions (API
key issue/revoke, webhook register/disable, ERP sync trigger/view-history), rather than a
permission per sub-resource — spec.md's FR-018 treats "API key management, ERP sync
configuration/triggering, and webhook registration" as one administrative capability class,
not three separately grantable ones. `integrations:read` exists for a future "view but not
manage" screen even though no user story in this phase's spec explicitly asks for read-only
external-integrations viewing beyond what an Admin already has — included for symmetry with
Phase 9's `config:view`/`config:manage` pair and because it costs nothing extra to seed. Both
codes are added to `backend/src/seed.py`'s `PERMISSIONS` list and to the `Admin` role's
permission set (`ADMIN_PERMISSION_CODES` already includes "every permission" by
construction, so no separate assignment step is needed there).

**Alternatives considered**:
- Reuse `config:manage` (from Phase 9) for integrations too — rejected, conflates two
  distinct admin surfaces (internal lookup/config data vs. external-system-facing
  credentials and webhooks) that should be independently grantable (e.g. a supervisor
  trusted with SLA policy config shouldn't automatically be able to issue API keys to
  external systems).

## Decision: `entity_type` values for audit logging — `api_key`, `webhook`, `erp_sync_job`, no schema change

**Rationale**: Phase 9's `AuditLogEntry.entity_type` is a free `String(50)`, not a
constrained enum/check constraint (confirmed against the actual model). FR-019 requires
logging API-key management, webhook registration changes, and ERP sync runs — each simply
calls the existing `audit_service.log(session, actor, "api_key" | "webhook" | "erp_sync_job",
entity_id, action, changes)` from the relevant service, with no migration or audit-log schema
change required.

**Alternatives considered**: None needed — this is a direct, low-risk reuse of an
already-extensible mechanism.
