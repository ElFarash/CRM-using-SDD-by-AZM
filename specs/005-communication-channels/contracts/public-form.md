# Contract: Public Support Request Form

Base path: `/api/public`. **Unauthenticated** — reachable by anonymous visitors (FR-012,
Constitution VII's documented, spec-required exception to auth-on-every-endpoint).

## POST /api/public/tickets

Submit a new support request without signing in (FR-012, FR-013, FR-014).

**Request body**:
```json
{
  "name": "string (required)",
  "contact": "string (required) — email address or phone number",
  "description": "string (required)"
}
```

**Response 201**: `{ "ticket_id": "uuid" }` — intentionally minimal; the response MUST NOT
include any other ticket/customer detail or require further interaction (FR-014, Acceptance
Scenario 3 — no internal CRM screens shown to the visitor).

**Response 422**: any required field missing/empty — rejected with a clear explanation before
any ticket is created (FR-013).

**Behavior**: `contact` is matched against existing customers the same way email's sender
address is (research.md); a new `Customer` is created if unmatched. The resulting ticket is
tagged `channel_type = "web_form"`, `category`/`priority` default to the system's default
category/priority (Phase 2 seed data), since the public form does not expose those choices to an
anonymous visitor.
