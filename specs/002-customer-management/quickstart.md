# Phase 1 Quickstart: Customer Management

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0 system,
via `docker compose up` (Constitution VIII).

## Prerequisites

- Phase 0 is deployed and working (see `specs/001-phase-0-foundation/quickstart.md`).
- After pulling this feature's code, rebuild and restart so the new `attachments_data` volume
  and migration are picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `customers`, `customer_notes`, `customer_attachments`, `customer_interactions` tables
exist in PostgreSQL, and an `attachments_data` volume is mounted into the backend container.

## Scenario 1 — Create & find a customer (User Story 1 / SC-001, SC-002, SC-006)

1. Sign in at `http://localhost:5732` with the seeded admin account.
2. Navigate to Customers → New Customer. Submit a name and an email.
   - **Expected**: redirected to the customer's detail view within ~1 minute of starting the
     form (SC-001); the customer now appears in the customer list.
3. Attempt to create a second customer with the same email.
   - **Expected**: rejected with a clear "already exists" message (contracts/customers.md,
     `409`), no second record created (SC-006).
4. From the customer list, search by the first customer's name, then by email, then by phone.
   - **Expected**: the customer is found in under ~10 seconds each time (SC-002).

## Scenario 2 — Edit a customer (User Story 2 / SC-007)

1. Open the customer created above, change the company name, save.
   - **Expected**: the new company name displays immediately and on a fresh page load (SC-007).
2. Create a second customer with a different email, then attempt to edit the first customer's
   email to match the second customer's email.
   - **Expected**: rejected with a clear message (contracts/customers.md, `409`); the original
     email is unchanged.

## Scenario 3 — Notes (User Story 3 / SC-003, SC-004)

1. Open a customer with no notes yet.
   - **Expected**: an explicit "no notes yet" state is shown (FR-011), not an error.
2. Add a note.
   - **Expected**: the note appears within ~2 seconds, attributed to the signed-in agent with a
     timestamp (SC-004).
3. Add a second note.
   - **Expected**: notes are listed most-recent-first.

## Scenario 4 — Attachments (User Story 4 / SC-003, SC-005)

1. Open a customer with no attachments yet.
   - **Expected**: an explicit "no attachments yet" state is shown (FR-015).
2. Upload a small PDF or image file.
   - **Expected**: it appears in the attachment list with uploader and timestamp; downloading it
     returns the original file (SC-005).
3. Attempt to upload a file over the size limit (10 MB) or of a disallowed type.
   - **Expected**: rejected with a clear message (contracts/customer-attachments.md, `422`).

## Scenario 5 — Interaction history (User Story 5)

1. Open a customer with no interaction history yet.
   - **Expected**: an explicit empty state is shown (FR-017).
2. Manually add an interaction entry (e.g., "Called customer about renewal").
   - **Expected**: it appears in the history with a timestamp and the recording agent's name.
3. Confirm there is no way to edit or delete the entry from the UI, and that the API has no
   corresponding endpoint (FR-018, contracts/customer-interactions.md).

## Cleanup

```bash
docker compose down
```
