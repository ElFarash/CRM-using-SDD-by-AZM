# Phase 5 Quickstart: SLA & Automation

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–4
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–4 are deployed and working. Email notifications (Scenario 5) additionally need the
  same `SMTP_*` `.env` configuration from Phase 4.
- After pulling this feature's code, rebuild and restart so the new migration and background
  escalation task are picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `sla_policies`, `notifications` tables exist; `tickets.response_due_at`/
`resolution_due_at` and `departments.last_round_robin_user_id` columns exist; backend logs show
the escalation check loop starting alongside the existing email poll loop.

## Scenario 1 — SLA Targets on Tickets (User Story 1 / SC-001, SC-002)

1. Add an SLA policy for a priority (e.g., "High" → 60 min response / 480 min resolution) via
   the SLA Policies admin screen.
2. Create a ticket with that priority.
   - **Expected**: the ticket's detail view shows response-due and resolution-due times matching
     the policy (SC-001).
3. Create a ticket with a priority that has no configured policy.
   - **Expected**: it still gets a default target (the hardcoded fallback per research.md), not
     a blank/missing SLA.
4. Change the first ticket's priority to one with a different policy.
   - **Expected**: both due times recalculate to match the new priority's policy (SC-002).

## Scenario 2 — Automatic Round-Robin Assignment (User Story 2 / SC-003)

1. Ensure a department has at least two active agents.
2. Create three tickets in a row for that department, without manually assigning any.
   - **Expected**: each is assigned to a different agent in that department, cycling evenly, no
     agent assigned twice before the others have each received one (SC-003).
3. Create a ticket with a manual assignee specified.
   - **Expected**: the manual assignee is kept; auto-assignment does not override it.
4. Deactivate all of a department's agents, then create a ticket for that department.
   - **Expected**: the ticket remains unassigned with a clear indication why, and is still
     created successfully.

## Scenario 3 — In-App Notifications (User Story 3 / SC-004)

1. Get a ticket assigned to an agent (from Scenario 2 or manually).
   - **Expected**: that agent sees a new notification within about a minute (SC-004).
2. Open the notification list, confirm unread/read distinction, mark one as read.
   - **Expected**: read state updates and persists on reload.
3. Check a fresh agent's notification list with none yet.
   - **Expected**: a clear empty state (FR-013).

## Scenario 4 — Scheduled Escalation (User Story 4 / SC-005, SC-006)

1. Create a ticket with an SLA policy whose response/resolution window has already effectively
   passed (e.g., a policy with a 1-minute target, then wait past it), and leave it Open.
2. Wait for the escalation check to run (~5 minutes) or trigger it directly if a manual trigger
   is exposed for testing.
   - **Expected**: the ticket is flagged escalated (SC-005); its history shows an escalation
     event; its assignee (or all active agents, if unassigned) gets a notification.
3. Wait for the next check cycle.
   - **Expected**: no duplicate escalation event or notification is produced for the same ticket
     (SC-006, FR-016).
4. Mark a similarly-overdue ticket Resolved before the next check runs.
   - **Expected**: it is not escalated once resolved, even though its due time already passed.

## Scenario 5 — Email Notifications (User Story 5 / SC-007)

1. With SMTP configured, trigger a new assignment (Scenario 2) or an SLA breach (Scenario 4).
   - **Expected**: the agent's email address receives an email describing the event, in addition
     to the in-app notification already visible from Scenario 3 (SC-007).
2. Temporarily break the SMTP configuration and trigger another assignment.
   - **Expected**: the in-app notification is still created and visible, even though the email
     failed (FR-019).

## Cleanup

```bash
docker compose down
```
