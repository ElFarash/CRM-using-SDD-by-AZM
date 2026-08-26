# Quickstart: Integrations

Validates the three user stories end-to-end against a running `docker compose up` stack
(backend :8002, frontend :5732).

## Prerequisites

- `docker compose up` running with migration `0010_integrations` applied.
- An Admin user (from Phase 9) with `integrations:manage` permission (seeded Admin role
  already includes it, per research.md).
- `settings.erp_source_url` pointing at a reachable mock JSON endpoint returning an array of
  `{ id, name, email?, phone?, company? }` records (a static JSON file served locally, or a
  simple mock HTTP server, is sufficient for this validation).
- A local HTTP endpoint capable of receiving and logging POST requests (e.g.
  `https://webhook.site` or a throwaway local listener) for Scenario 3.

## Scenario 1 — Public API access (User Story 1)

1. As Admin, `POST /api/api-keys {"name": "QA Test Integration"}`. Save the returned `token`
   — it will not be shown again.
2. Using `Authorization: Bearer <token>`, call
   `POST /api/integrations/v1/customers {"name": "Acme Test Co", "email": "acme@example.com"}`
   — expect `201` with a `PublicApiCustomerOut` body, no `portal_password_hash` or
   `external_source_id` field present.
3. Using the same key, call `POST /api/integrations/v1/tickets` referencing the customer
   from step 2 — expect `201`. Confirm the ticket appears in the normal internal
   `GET /api/tickets` list (as Admin, via JWT) identically to an agent-created ticket.
4. Call any `/api/integrations/v1/*` endpoint with no `Authorization` header — expect `401`.
5. As Admin, `PATCH /api/api-keys/{id} {"is_active": false}`. Retry step 2's request with the
   now-revoked key — expect `401` immediately.
6. Rapidly repeat step 2's request past `settings.api_key_rate_limit_per_minute` using a
   fresh active key — expect a `429` once the limit is exceeded.

## Scenario 2 — ERP customer sync (User Story 2)

1. As Admin, `POST /api/erp-sync-runs` against a mock source containing 3 sample customer
   records not yet in the CRM. Poll `GET /api/erp-sync-runs/{id}` until `status: "succeeded"`.
   Confirm `created_count: 3`.
2. Confirm the 3 new `Customer` records are visible via `GET /api/customers`, each showing
   `external_source_id` set and a `last_synced_at` timestamp (surfaced in the admin UI as an
   "ERP-synced" indicator per FR-010).
3. Edit the mock source's data for one existing record (change its `name`), then trigger a
   second sync run. Confirm `updated_count: 1`, `created_count: 0` on the new run, and that
   the corresponding CRM customer's name changed to match — no duplicate customer created
   (SC-004).
4. Add one malformed record to the mock source (e.g. missing `name`) alongside 2 valid ones,
   trigger a sync. Confirm the run finishes with `skipped_count: 1`, an entry in `errors`
   describing the skipped record, and the 2 valid records still processed successfully.

## Scenario 3 — Outbound webhooks (User Story 3)

1. As Admin, `POST /api/webhooks {"target_url": "<your test endpoint>", "event_types":
   ["ticket.closed"]}`.
2. Close an existing open ticket (via the normal internal ticket status update). Within a
   few seconds, confirm the test endpoint received a POST containing the ticket's id and
   `event_type: "ticket.closed"`.
3. `GET /api/webhooks/{id}/deliveries` — confirm one entry with `status: "delivered"` and a
   `last_response_status` of whatever your test endpoint returned.
4. Register a second webhook pointed at an unreachable URL (e.g. `http://127.0.0.1:1`),
   subscribed to `ticket.closed`. Close another ticket — confirm the *ticket close action
   itself succeeds immediately* for the user (SC-006), while
   `GET /api/webhooks/{id}/deliveries` shows the delivery cycling through `retry_due` and
   eventually `failed` after `settings.webhook_max_retries` attempts, without ever blocking
   the original request.
5. `PATCH /api/webhooks/{id} {"is_active": false}` on the first (working) webhook, then close
   a third ticket — confirm no new delivery row is created for that registration.

## Expected outcome

All three scenarios pass without any direct database access, matching SC-001 through SC-006
in spec.md. Re-run `docker compose up` from a clean volume once to confirm migration
`0010` applies cleanly and the new `integrations:manage`/`integrations:read` permissions are
seeded and present on the Admin role on first boot.
