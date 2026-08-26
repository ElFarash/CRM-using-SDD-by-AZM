# Quickstart: Platform Polish

Validates the four user stories end-to-end against a running `docker compose up` stack
(backend :8002, frontend :5732). Stories 1–2 are primarily manual/visual QA passes (no single
API call proves "every screen is translated"); Stories 3–4 have concrete API-level checks.

## Prerequisites

- `docker compose up` running with migration `0011_platform_polish` applied.
- An Admin user (from Phase 9) with `config:manage` permission.
- Existing sample data: at least 2 departments/branches, some tickets/customers assigned to
  each, some unassigned (per spec.md Edge Cases).

## Scenario 1 — Complete bilingual & RTL coverage (User Story 1)

1. Log in, switch preferred language to Arabic via the language toggle.
2. Navigate through every top-level screen: dashboard, ticket list/detail, customer
   list/detail, tasks, quick replies, SLA policies, KB articles, reports (all 4 + the
   consolidated dashboard), admin (roles, audit log, ticket settings, API keys, ERP sync,
   webhooks, org, branding), and the customer portal (sign-up, sign-in, submit ticket, view
   tickets, browse KB) — confirm no English text remains and `<html dir="rtl">` is set
   throughout.
3. On at least 3 screens containing a table or multi-column form, visually confirm RTL
   mirroring (column order, icon direction, alignment) is correct.
4. Switch back to English mid-session on any screen — confirm the layout flips back to LTR
   immediately without a page reload.
5. Run the scripted leaf-key-parity check (flatten `en`/`ar` translation.json, diff key
   sets) — expect zero keys present in one file and missing from the other.

## Scenario 2 — Mobile-responsive experience (User Story 2)

1. Using browser dev tools' device emulation, load the customer portal's ticket submission
   form at a 375px-wide viewport — confirm no horizontal scroll, all fields/buttons reachable.
2. Load the agent ticket list and a ticket detail view at a 768px-wide (tablet) viewport —
   confirm the list and detail panel both remain usable and every ticket action (reply,
   assign, change status) is tappable.
3. Load a management report and the audit log at 375px — confirm tables/charts adapt (
   contained scroll or stacked layout) rather than breaking the page.
4. Rotate the emulated viewport between portrait/landscape on an in-progress form — confirm
   no data loss.

## Scenario 3 — Multi-department & multi-branch workflows (User Story 3)

1. As Admin, `POST /api/org/departments {"name": "QA Test Dept", "code": "QATD"}`. Confirm it
   appears in `GET /api/org/departments` with `assigned_user_count: 0`, `open_ticket_count: 0`.
2. Create a ticket assigned to that department (via the normal ticket creation flow with
   `department_id` set). Confirm `GET /api/org/departments` now shows
   `open_ticket_count: 1` for it.
3. `GET /api/tickets?department_id=<id>` — confirm only that department's ticket is returned.
   Repeat for `GET /api/customers?department_id=<id>` and one report endpoint with the same
   filter.
4. Attempt `PATCH /api/org/departments/{id} {"is_active": false}` on the department with the
   open ticket — confirm the response includes a non-null `warning` with
   `open_ticket_count: 1`, the deactivation still succeeds, and the previously-created
   ticket's `department_id` is unchanged (assignment preserved, per FR-011).
5. Confirm a ticket with no department/branch assigned still appears in the unfiltered
   `GET /api/tickets` list and is correctly excluded from any `department_id=...`-filtered
   call (per spec.md Edge Cases).

## Scenario 4 — Custom branding (User Story 4)

1. `GET /api/branding` with no auth header — expect `200` with `logo_url: null`,
   `primary_color_hex: null` (default state).
2. As Admin, `PATCH /api/branding` (multipart) with a small PNG logo and
   `primary_color_hex=#1D4ED8`. Confirm `200` and `GET /api/branding` now reflects both.
3. Load the frontend login screen (logged out) — confirm the uploaded logo and color appear
   without needing to log in first.
4. Trigger an outbound email (e.g. close a ticket with a registered notification, or use an
   existing notification-triggering action) — confirm the received email is a multipart
   message containing an HTML part with the logo and accent color, and that a plain-text part
   is still present (fallback).
5. As Admin, `PATCH /api/branding` with `remove_logo=true&remove_color=true` — confirm
   `GET /api/branding` reverts to `null`/`null` and the frontend falls back to default
   branding with no visual defect.
6. Attempt `PATCH /api/branding` with an oversized or non-image file — expect `422` with a
   specific validation message, and confirm `GET /api/branding` is unchanged.

## Expected outcome

All four scenarios pass without any direct database access, matching SC-001 through SC-007
in spec.md. Re-run `docker compose up` from a clean volume once to confirm migration `0011`
and the seeded default `BrandingConfiguration` row apply cleanly on first boot.
