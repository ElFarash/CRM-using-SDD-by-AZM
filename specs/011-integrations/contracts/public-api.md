# Contract: External Public API (API-key authenticated)

Base path: `/api/integrations/v1`. Every endpoint requires an `Authorization: Bearer
<api-key>` header (a raw API key token, not a JWT) validated by `require_api_key()`. No
cookie/session auth. Rate-limited per key (FR-006) — responses over the limit return `429`
with a `Retry-After` header.

## `POST /api/integrations/v1/tickets`

- **Auth**: valid, active API key.
- **Request**: `PublicApiTicketCreate` — `{ title, description?, category_code,
  priority_code, customer: { name, email?, phone?, company? } | customer_id }` (accepts
  either an existing `customer_id` or inline customer fields, which internally calls
  `customer_service.create_customer`/lookup exactly as `intake_service` does for other
  channels, keeping external-created tickets indistinguishable in the rest of the system
  from ones created by an agent).
- **Response 201**: `PublicApiTicketOut` — `{ id, title, status, category, priority,
  customer_id, created_at }` (no `assignee_id`, no internal-only fields).
- **Errors**: `401` invalid/missing/revoked key, `422` validation, `429` rate limited.

## `GET /api/integrations/v1/tickets/{ticket_id}`

- **Auth**: valid, active API key.
- **Response 200**: `PublicApiTicketOut`
- **Errors**: `401`, `404`, `429`.

## `GET /api/integrations/v1/tickets`

- **Auth**: valid, active API key.
- **Query params**: `page`, `page_size` (standard pagination convention already used by
  `tickets`/`customers` internal endpoints).
- **Response 200**: `{ "items": [PublicApiTicketOut, ...], "total": int }`

## `POST /api/integrations/v1/customers`

- **Auth**: valid, active API key.
- **Request**: `PublicApiCustomerCreate` — `{ name, email?, phone?, company? }` (same
  email-or-phone-required validation as the internal `CustomerCreate` schema).
- **Response 201**: `PublicApiCustomerOut` — `{ id, name, email, phone, company, created_at }`
  (no `portal_password_hash`, no `external_source_id`/`last_synced_at` — those are internal
  ERP-linkage fields, not part of the external contract).
- **Errors**: `401`, `422`, `429`.

## `GET /api/integrations/v1/customers/{customer_id}`

- **Auth**: valid, active API key.
- **Response 200**: `PublicApiCustomerOut`
- **Errors**: `401`, `404`, `429`.

## `GET /api/integrations/v1/customers`

- **Auth**: valid, active API key.
- **Query params**: `page`, `page_size`.
- **Response 200**: `{ "items": [PublicApiCustomerOut, ...], "total": int }`

Every request updates the authenticating `ApiKey.last_used_at` and is attributable to that
key (FR-007) — internal write paths (`ticket_service.create_ticket`,
`customer_service.create_customer`) accept an `actor_id: uuid.UUID | None`; for API-key-
originated writes, `actor_id` is `None` (no `User` performed the action) and the acting
`ApiKey.id` is recorded separately wherever this phase's audit/traceability needs it (ticket/
customer creation itself doesn't audit-log per Phase 9 scope — only tickets/customers/users/
KB do, and this endpoint's calls into those services already trigger that same audit path
with `actor=None`, consistent with how `public.py`'s existing unauthenticated ticket
submission behaves today).
