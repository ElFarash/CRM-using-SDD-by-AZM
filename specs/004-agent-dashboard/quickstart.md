# Phase 3 Quickstart: Agent Dashboard

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–2
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–2 are deployed and working.
- After pulling this feature's code, rebuild and restart so the new migration is picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `tasks`, `ticket_comments`, `quick_replies` tables exist; `GET /api/tickets` accepts
the new `customer_id` filter with no error.

## Scenario 1 — My Tickets Dashboard (User Story 1 / SC-001, SC-002)

1. Sign in, ensure at least one ticket exists and is assigned to the signed-in agent (create one
   under Tickets and assign it if needed, using Phase 2's flow).
2. Navigate to the Dashboard.
   - **Expected**: only tickets assigned to the signed-in agent appear (SC-002); status/priority
     counts match what's shown (FR-002); orientation is possible within ~10 seconds (SC-001).
3. Sign in as (or switch to) an agent with no assigned tickets.
   - **Expected**: a clear "no tickets assigned" empty state, not an error (FR-003).
4. Click a ticket from the dashboard.
   - **Expected**: opens that ticket's existing Phase 2 detail view (FR-004).

## Scenario 2 — Customer Info Panel (User Story 2 / SC-003)

1. Open a ticket linked to a customer who has notes and at least one other ticket.
   - **Expected**: the ticket detail view shows a panel with the customer's name/contact
     details, recent notes, and other tickets — all without navigating away (SC-003).
2. Open a ticket linked to a customer with no notes and no other tickets.
   - **Expected**: each section of the panel shows its own empty state, not an error.

## Scenario 3 — Tasks (User Story 3 / SC-004)

1. From the dashboard, create a task with a title and due date, optionally linked to the ticket
   from Scenario 1.
   - **Expected**: appears in the task list as incomplete within ~30 seconds (SC-004).
2. Mark it complete via the checkbox.
   - **Expected**: reflected as complete in the list.
3. View the dashboard with no tasks (a fresh agent).
   - **Expected**: a clear "no tasks yet" empty state.

## Scenario 4 — Internal Collaboration (User Story 4 / SC-005)

1. Open a ticket with no internal comments yet.
   - **Expected**: an explicit empty state is shown (FR-013).
2. Add an internal comment, including an `@colleague` mention.
   - **Expected**: appears in the internal comments area, clearly separated from the Phase 2
     customer-facing history, attributed and timestamped; a reload (simulating a colleague
     checking) shows it within ~2 seconds (SC-005). The `@colleague` text is stored/displayed as
     plain text with no validation or notification (FR-012).

## Scenario 5 — Quick Replies (User Story 5 / SC-006, SC-007)

1. Navigate to Quick Replies (with none configured yet).
   - **Expected**: a clear "no quick replies yet" state (FR-016, SC-007).
2. Create a quick reply with a title and body.
   - **Expected**: appears in the list.
3. From a ticket detail view, open the quick reply picker and select it.
   - **Expected**: its text is inserted into the reply box in a single action, ready to edit
     (SC-006).
4. Delete the quick reply.
   - **Expected**: no longer appears in the list or picker.

## Cleanup

```bash
docker compose down
```
