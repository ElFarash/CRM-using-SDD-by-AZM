# Phase 1 Data Model: Platform Polish

One new table ships in migration `0011_platform_polish.py`, chained after
`0010_integrations.py`. No existing table's schema changes — Department, Branch, Ticket, and
Customer already carry every column this phase needs (per research.md).

## New Entity

### `BrandingConfiguration`

Singleton pattern: the application always reads/writes a single well-known row (seeded once
in `seed.py`; the service layer never creates a second row — `update()` always updates the
existing row, never inserts).

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | fixed sentinel value seeded once, not user-facing |
| `logo_path` | String(255), nullable | relative path under the `attachments_data` volume's `branding/` subdirectory; `NULL` = no custom logo, default branding applies |
| `primary_color_hex` | String(7), nullable | e.g. `#1D4ED8`; `NULL` = default theme color applies |
| `updated_by_user_id` | UUID FK → `users.id`, nullable, `ON DELETE SET NULL` | |
| `updated_at` | Timestamp, not null | |

No relationships to Department/Branch — branding is explicitly organization-wide per
spec.md's Assumptions, not branch-scoped (research.md).

## Extended Entities (no schema change — response/query shape only)

### `Department` / `Branch` (existing tables, unchanged columns)

Read responses (`GET /api/org/departments`, `/api/org/branches`) gain two computed fields,
not stored columns:

- `assigned_user_count: int` — `COUNT(users) WHERE department_id = :id AND is_active = true`
  (Department) / `WHERE branch_id = :id` (Branch)
- `open_ticket_count: int` — `COUNT(tickets) WHERE department_id = :id AND status != 'closed'`
  (Department) / `WHERE branch_id = :id AND status != 'closed'` (Branch)

Deactivation (`PATCH .../{id} {"is_active": false}`) response, when active assignments exist,
includes a warning payload (not an error — per FR-011, the action is preserved, not blocked):

- `warning: { assigned_user_count: int, open_ticket_count: int } | null`

### `Ticket` / `Customer` (existing tables, unchanged columns)

List endpoints (`GET /api/tickets`, `GET /api/customers`) gain two new optional query
parameters, filtering on the existing `department_id`/`branch_id` columns:

- `department_id: uuid.UUID | None`
- `branch_id: uuid.UUID | None`

### Reports (all four existing report endpoints, unchanged underlying tables)

`GET /api/reports/{ticket-volume,sla-performance,agent-performance,csat}` gain the same two
optional query parameters, applied as an additional filter alongside the existing date-range
params, scoping the aggregate computation to tickets in the given department/branch.

## Validation Rules (from spec.md Functional Requirements)

- **FR-011**: Deactivating a Department/Branch with active assignments MUST succeed (not be
  blocked) but MUST surface the `warning` payload described above so the admin UI can confirm
  before/after the action; existing FK references on `User`/`Ticket`/`Customer` rows are left
  untouched (they already tolerate a deactivated — not deleted — Department/Branch, per
  Phase 9's `is_active` pattern).
- **FR-014**: `branding_service.update_logo` validates the uploaded file's content type
  against an image allowlist (PNG/JPEG/SVG) and a size cap (2MB) before writing, reusing
  `attachment_storage.py`'s validation approach; a rejected upload leaves the existing
  `logo_path` untouched (no partial/corrupted state).
- **FR-015**: `branding_service.get_active()` returns `logo_path: null`,
  `primary_color_hex: null` when unconfigured or after a "remove branding" action — the
  frontend `ThemeProvider` (research.md) treats `null` as "use default," never as an error
  state.

## State Transitions

- **BrandingConfiguration**: single row, no create/delete — only `update()` (set logo/color)
  and `clear()` (set both back to `NULL`, i.e. "remove branding," per spec.md Acceptance
  Scenario 4 under User Story 4). Not a multi-state entity.
- **Department / Branch**: unchanged from Phase 9 (`active ⇄ inactive`, reversible) — this
  phase adds the pre-deactivation warning surfaced in the response, not a new state.
