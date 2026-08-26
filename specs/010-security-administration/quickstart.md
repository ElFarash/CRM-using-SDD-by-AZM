# Quickstart: Security & Administration

Validates the three user stories end-to-end against a running `docker compose up` stack
(backend :8002, frontend :5732).

## Prerequisites

- `docker compose up` running with the migration `0009_security_administration` applied
  (Alembic runs automatically on backend startup, consistent with prior phases).
- Seeded Admin user available via `seed_admin_email` / `seed_admin_password` (`.env`), now
  assigned the seeded **Admin** role.
- A second test user created ahead of time (e.g. via `POST /api/users` or existing seed data)
  with no roles assigned, to use as the "restricted user" in Scenario 1.

## Scenario 1 — RBAC enforcement (User Story 1)

1. Log in as Admin (`POST /api/auth/login`), confirm `GET /api/auth/me` returns
   `"roles": ["Admin"]` and a `permissions` array containing `tickets:delete`.
2. As Admin, open the Role management screen (`/admin/roles` in the frontend), create a role
   "Read Only" with only `tickets:read` and `customers:read` selected. Assign it to the test
   user via `PUT /api/users/{id}/roles`.
3. Log in as the test user. Confirm `GET /api/auth/me` shows `"roles": ["Read Only"]`.
4. As the test user, attempt `DELETE /api/tickets/{id}` on an existing ticket — expect
   `403`. Confirm the frontend ticket detail page does not render a delete button for this
   user (FR-004).
5. As Admin, edit the "Read Only" role and remove `tickets:read`. Without the test user
   logging out, repeat a `GET /api/tickets` call as that user — expect `403` immediately
   (FR-012, no logout/login required).
6. As Admin, attempt to remove `roles:manage` from every role that currently grants it (or
   remove the Admin role from the only user holding it) — expect `409`, change rejected
   (FR-005).

## Scenario 2 — Audit log (User Story 2)

1. As Admin, update an existing ticket's `status` field via `PATCH /api/tickets/{id}`.
2. Call `GET /api/audit-log?entity_type=ticket&entity_id={id}` — expect one entry with
   `action: "update"`, correct `actor_id`/`actor_name_snapshot`, and
   `changes: {"status": {"before": "...", "after": "..."}}`.
3. Delete a user (`DELETE`/deactivate path on `/api/users/{id}` per whatever the existing
   user deactivation endpoint is) — confirm an audit entry with `entity_type: "user"` exists
   and, after the underlying user row is gone, `GET /api/audit-log?entity_type=user` still
   returns that entry with a populated `actor_name_snapshot` (FR-007).
4. Log in as the test user (no `audit:view` permission) and call `GET /api/audit-log` —
   expect `403`.

## Scenario 3 — System configuration screens (User Story 3)

1. As Admin, call `POST /api/ticket-categories` to add a new category "Billing". Confirm it
   appears in `GET /api/ticket-categories` (default active-only) and is selectable on the
   ticket creation form in the frontend.
2. Deactivate an existing priority in use by an open ticket:
   `PATCH /api/ticket-priorities/{id} {"is_active": false}`. Confirm:
   - `GET /api/ticket-priorities` (active-only) no longer includes it.
   - The existing open ticket referencing it still displays its priority name correctly.
   - The ticket edit form's priority dropdown no longer offers it as a new selection.
3. As Admin, edit an SLA policy's `response_minutes`. Confirm a newly created ticket picks up
   the new target while an already-open ticket's existing `response_due_at` is unchanged.
4. Log in as a user with only `config:view` (not `config:manage`) and open
   `/admin/departments` — confirm the screen renders read-only (no create/edit controls).

## Expected outcome

All three scenarios pass without any direct database access, matching SC-001 through SC-006
in spec.md. Re-run `docker compose up` from a clean volume once to confirm the migration and
seed data (permissions, default roles, Admin role assignment) apply cleanly on first boot.
