# Phase 8 Quickstart: Reports & Management

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–7
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–7 are deployed and working, with some ticket history (create a handful of tickets
  across statuses/categories/priorities if starting from a fresh environment).
- No new migration in this phase — a plain rebuild picks up the new backend/frontend code:

```bash
docker compose up --build -d
```

## Scenario 1 — Ticket Volume Report (User Story 1 / SC-001)

1. Open the ticket volume report as a signed-in staff user.
   - **Expected**: counts by status, category, and priority match the tickets that actually
     exist (cross-check against the Tickets list).
2. Switch the time period to a narrower range that excludes some existing tickets.
   - **Expected**: counts update to reflect only tickets created in that range.
3. Select a period with no tickets at all (e.g., a date range in the past before any ticket
   existed).
   - **Expected**: an explicit "no data for this period" state, not an error or blank screen.

## Scenario 2 — SLA Performance Report (User Story 2 / SC-002)

1. Ensure at least one ticket has left `open` before its response due time, one is still
   `open` and past its response due time, and one is `open` and not yet past due.
2. Open the SLA performance report for a period covering those tickets.
   - **Expected**: met/breached percentages reflect the first two tickets; the still-open,
     not-yet-due ticket is excluded from the percentage (undetermined), consistent with the
     escalation system's own breach logic (research.md).
3. Confirm the average response and resolution times shown are plausible given the tickets
   used above.

## Scenario 3 — Agent Performance Report (User Story 3 / SC-003)

1. Ensure at least one agent has one or more closed tickets, and at least one agent has none in
   the period.
2. Open the agent performance report.
   - **Expected**: the agent with closed tickets shows a tickets-closed count, an average
     handle time, and an SLA compliance percentage; the agent with none shows explicit
     zero/null values rather than being omitted from the list.

## Scenario 4 — CSAT Report (User Story 4 / SC-004)

1. As a portal customer (Phase 7), rate at least two closed tickets on different days (or
   simulate distinct `csat_submitted_at` values across the period if testing in a single
   session).
2. Open the CSAT report.
   - **Expected**: the overall average rating and total ratings count match; the trend view
     shows a per-period breakdown.
3. Open the CSAT report for a period with no ratings.
   - **Expected**: an explicit "no ratings yet" state, not an error or a `0` average.

## Scenario 5 — Consolidated Management Dashboard (User Story 5 / SC-005)

1. Open the management dashboard.
   - **Expected**: all four report sections (volume, SLA, agent performance, CSAT) render on
     one page, each consistent with its standalone report page, within about 5 seconds.
2. Change the dashboard's shared date-period selector.
   - **Expected**: all four sections update together.
3. Pick a period where one section (e.g., CSAT) has no data.
   - **Expected**: that section shows its own empty state without blocking the other three
     sections from rendering their data.
4. Attempt a custom range where the start date is after the end date, on any report or the
   dashboard.
   - **Expected**: rejected with a clear validation message; the previously shown period stays
     visible.

## Cleanup

```bash
docker compose down
```
