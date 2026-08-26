# Phase 2 Quickstart: Ticket Management

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0/1
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0 and 1 are deployed and working (see their respective quickstart.md files).
- After pulling this feature's code, rebuild and restart so the new migration is picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `ticket_categories`, `ticket_priorities`, `tickets`, `ticket_events` tables exist, and
the default categories (General, Billing, Technical) and priorities (Low, Medium, High, Urgent)
are present without any manual setup (FR-017).

## Scenario 1 — Create & find a ticket (User Story 1 / SC-001, SC-002)

1. Sign in at `http://localhost:5732`, ensure at least one customer exists (create one under
   Customers if needed).
2. Navigate to Tickets → New Ticket. Select the customer, pick a category and priority, enter a
   title and description, submit.
   - **Expected**: redirected to the ticket's detail view within ~1 minute; status shows "Open"
     (SC-001).
3. Attempt to submit a new ticket with no title.
   - **Expected**: rejected with a clear explanation (FR-002), no ticket created.
4. From the ticket list, confirm the new ticket appears with title, customer, status, priority.
   Open its detail view.
   - **Expected**: found and opened within ~15 seconds (SC-002); full detail matches what was
     entered.

## Scenario 2 — Assign & reassign (User Story 2)

1. Open the ticket created above, assign it to a user from the dropdown of active users.
   - **Expected**: the ticket now shows that user as assignee, both in detail and list views.
2. Reassign it to a different active user.
   - **Expected**: only the new assignee is shown; the previous one is no longer listed as
     current.

## Scenario 3 — Status workflow & escalation (User Story 3 / SC-003, SC-004)

1. Move the ticket Open → In Progress → Resolved → Closed, checking the status updates after
   each step (SC-003).
2. Attempt an invalid transition (e.g., reload a "Closed" ticket and try to jump straight to
   "In Progress" via a route other than the reopen action, or attempt Open → Closed directly on
   a fresh ticket).
   - **Expected**: rejected with a clear explanation (FR-012, SC-004).
3. Reopen the Closed ticket.
   - **Expected**: status moves to "In Progress" (FR-011).
4. Toggle the escalation flag on, independent of the current status.
   - **Expected**: the ticket is visibly marked escalated in both list and detail views; toggle
     it off again and confirm the mark disappears.

## Scenario 4 — Ticket history (User Story 4 / SC-005)

1. Open the ticket's History tab.
   - **Expected**: see a "created" entry, plus one entry each for the status changes and
     assignment/reassignment performed above, in chronological order, each attributed to the
     signed-in agent (SC-005).
2. Confirm there is no way to edit or delete any entry from the UI, and that the API has no
   corresponding write endpoint (FR-016, contracts/ticket-events.md).

## Scenario 5 — Manage categories & priorities (User Story 5 / SC-006, SC-007)

1. Navigate to the ticket categories/priorities admin screen. Add a new category, e.g. "Returns".
   - **Expected**: it appears in the list and is immediately selectable on the ticket creation
     form (SC-006), no restart/redeploy needed.
2. Attempt to delete a category currently used by the ticket created in Scenario 1.
   - **Expected**: rejected with a clear explanation naming how many tickets use it (SC-007).
3. Delete the unused "Returns" category created in step 1.
   - **Expected**: removed successfully, no longer selectable.

## Cleanup

```bash
docker compose down
```
