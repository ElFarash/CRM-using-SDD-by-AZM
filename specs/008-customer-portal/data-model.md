# Phase 1 Data Model: Customer Portal

No new tables. Two existing tables gain new nullable columns.

## `customers` (MODIFIED)

| Column | Type | Nullable | Notes |
|---|---|---|---|
| *(existing columns unchanged)* | | | `id`, `name`, `email`, `phone`, `company`, `department_id`, `branch_id`, `created_at`, `updated_at` |
| `portal_password_hash` | `VARCHAR(255)` | Yes | `NULL` = this customer has no portal account. Hashed via the existing `hash_password` (bcrypt via passlib) — never stored/logged plaintext (Constitution VII). |
| `portal_account_created_at` | `TIMESTAMPTZ` | Yes | Set once, at sign-up. `NULL` alongside `portal_password_hash` when no portal account exists. |

**Validation rules**:
- A portal sign-up MUST fail with 409 when the target `Customer.email` already has
  `portal_password_hash IS NOT NULL` (FR-004).
- A portal sign-up for an email with no existing `Customer` row creates one; for an email that
  matches an existing `Customer` (created via any channel) with `portal_password_hash IS NULL`,
  it attaches the portal fields to that existing row rather than creating a duplicate (FR-003),
  reusing the existing `email`-uniqueness constraint already enforced on `customers.email`.

**Relationships**: Unchanged — a `Customer` still has zero or more `Ticket`s. The portal
account is not a separate related entity; it is a state on the `Customer` row itself (see
research.md's "Decision: Portal account lives on `Customer`").

## `tickets` (MODIFIED)

| Column | Type | Nullable | Notes |
|---|---|---|---|
| *(existing columns unchanged)* | | | `id`, `title`, `description`, `status`, `is_escalated`, `category_id`, `priority_id`, `customer_id`, `assignee_id`, `department_id`, `branch_id`, `response_due_at`, `resolution_due_at`, `created_at`, `updated_at` |
| `csat_rating` | `SMALLINT` | Yes | `CHECK (csat_rating IS NULL OR csat_rating BETWEEN 1 AND 5)`. |
| `csat_comment` | `TEXT` | Yes | Optional free text accompanying the rating. |
| `csat_submitted_at` | `TIMESTAMPTZ` | Yes | Presence marks "already rated for the current closure"; drives the portal's rating-prompt visibility (FR-014). |

**Validation rules**:
- A rating submission MUST be rejected (409) unless `status == "closed"` (FR-014, edge case:
  "ticket not yet closed → no prompt").
- A rating submission MUST be rejected (409) when `csat_submitted_at IS NOT NULL` (FR-013: at
  most one rating per closure).
- `csat_rating` MUST be an integer 1–5; `csat_comment` is optional.
- **State transition side effect** (in `ticket_service.change_status`, not a new entity):
  when a status change's `new_status == "closed"` and `old_status != "closed"` and the ticket's
  existing `csat_submitted_at IS NOT NULL`, the transaction also resets `csat_rating`,
  `csat_comment`, and `csat_submitted_at` to `NULL` — see research.md for the full rationale.
  This never fires on a ticket's *first* closure (nothing to clear yet).

**Relationships**: Unchanged. CSAT is scoped 1:1 to the ticket's current closure, not a
separate related entity (see research.md's "Decision: CSAT fields live on `Ticket`").

## `channel_messages` (NO SCHEMA CHANGE — new value in existing string column)

`channel_type` gains a new valid application-level value, `"portal"`, alongside the existing
`"email"`, `"whatsapp"`, `"sms"`, `"live_chat"`, `"web_form"`. This column is a plain
`String(20)` (not a DB enum — see Phase 6/prior-phase precedent), so no migration is required
for this specific change; it is documented here because it is a new value produced by this
feature, not because the schema itself changes. `actor_id` is `NULL` for portal-authored
(customer) inbound messages, consistent with how inbound messages from every other channel are
also actor-less until an agent (a `User`) sends an outbound reply.

## Non-database entities

- **`get_current_customer` auth context**: not a table — a request-scoped dependency resolving
  a validated JWT (`typ == "customer"`) to a `Customer` row, mirroring `get_current_user`.
- **Portal JWT `typ` claim**: not a table — see research.md.
