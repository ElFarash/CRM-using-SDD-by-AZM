# Phase 0 Quickstart: Foundation

Validates the end-to-end happy path from spec.md: sign in, see the landing area, switch
language, view Departments/Branches — all via `docker compose up` per Constitution VIII.

## Prerequisites

- Docker and Docker Compose installed.
- A `.env` file at the repo root (copy from `.env.example`) with at minimum:
  - `DATABASE_URL` (PostgreSQL connection string)
  - `JWT_SECRET`
  - `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (used to provision the initial account — FR-013)

## Bring the system up

```bash
docker compose up --build
```

Expected: backend reachable at `http://localhost:8002`, frontend at `http://localhost:5732`,
system ready within 5 minutes (SC-005).

## Apply migrations (if not run automatically on backend startup)

```bash
docker compose exec backend alembic upgrade head
```

Expected: `users`, `departments`, `branches` tables exist in PostgreSQL.

## Scenario 1 — Sign in (User Story 1 / SC-001, SC-004)

1. Open `http://localhost:5732`.
2. Sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
   - **Expected**: redirected to the landing area within ~10 seconds, confirming authentication
     (see `GET /api/auth/me` in [contracts/auth.md](./contracts/auth.md)).
3. Sign out, then attempt sign-in with a wrong password.
   - **Expected**: generic rejection message within ~3 seconds, no field-specific hint (FR-002).

## Scenario 2 — Language & RTL (User Story 2 / SC-002, SC-006)

1. While signed in, switch the language selector to Arabic.
   - **Expected**: all visible text switches to Arabic; page direction becomes `rtl`.
2. Sign out and sign back in.
   - **Expected**: language preference (Arabic) is remembered automatically (FR-007).
3. Switch back to English.
   - **Expected**: layout returns to `ltr`, text switches back.

## Scenario 3 — Departments & Branches overview (User Story 3 / SC-003)

1. From the landing area, navigate to the Departments/Branches overview (within 2 clicks).
2. If no seed data exists yet, confirm the empty state is shown (not an error) — see
   [contracts/org.md](./contracts/org.md).
3. Insert sample rows (via the first Alembic migration's seed data, or a one-off insert) and
   reload — confirm the list renders the configured departments and branches.

## Cleanup

```bash
docker compose down -v
```
