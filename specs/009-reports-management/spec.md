# Feature Specification: Reports & Management

**Feature Branch**: `009-reports-management`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 8: Reports & Management"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Ticket Volume Report (Priority: P1)

A manager wants to understand how many tickets are coming in and how they break down, without
running a database query, so they can spot workload trends.

**Why this priority**: Ticket volume is the most basic operational question a manager asks
("how much work is coming in and what kind"); every other report in this phase builds on the
same underlying ticket data, so this establishes the report-viewing pattern first.

**Independent Test**: Can be fully tested by opening the ticket volume report, selecting a time
period, and confirming the counts shown by status, category, and priority match the tickets
that actually exist in that period.

**Acceptance Scenarios**:

1. **Given** tickets exist across multiple statuses, categories, and priorities, **When** a
   manager opens the ticket volume report, **Then** they see ticket counts broken down by
   status, by category, and by priority.
2. **Given** the ticket volume report is open, **When** the manager selects a specific time
   period (e.g., last 7 days, last 30 days, or a custom date range), **Then** the counts update
   to reflect only tickets created within that period.
3. **Given** no tickets exist for the selected period, **When** the manager views the report,
   **Then** it shows a clear "no data for this period" state rather than an error or blank
   screen.

---

### User Story 2 - View SLA Performance Report (Priority: P1)

A manager wants to know how well the team is meeting its response and resolution commitments,
so they can identify where service is falling short.

**Why this priority**: SLA compliance is a core operational health signal tied directly to
Phase 5's SLA & Automation work; managers need this as early as ticket volume to judge whether
current staffing/process is working.

**Independent Test**: Can be fully tested by opening the SLA performance report and confirming
the percentage of tickets meeting vs. breaching their response/resolution targets, and the
average response/resolution time, match what can be manually verified from a small set of
tickets with known due times and completion times.

**Acceptance Scenarios**:

1. **Given** tickets with recorded response and resolution due times exist, **When** a manager
   opens the SLA performance report, **Then** they see the percentage of tickets that met their
   response-time target and the percentage that breached it, and the same for resolution time.
2. **Given** the same report, **When** the manager views it, **Then** they also see the average
   response time and average resolution time across the selected period.
3. **Given** a ticket that is still open with no resolution recorded yet, **When** SLA
   performance is calculated, **Then** that ticket is excluded from the resolution-time
   average and breach percentage until it is resolved or closed (it cannot yet be judged met
   or breached).
4. **Given** the manager narrows the report to a specific time period, **When** the report
   recalculates, **Then** only tickets created (or due) within that period are included.

---

### User Story 3 - View Agent Performance Report (Priority: P2)

A manager wants to see how individual agents are performing — how many tickets they've closed,
how long they take, and how well they meet SLA — so they can recognize strong performance and
identify where support or coaching is needed.

**Why this priority**: Valuable for people-management decisions, but the team-wide volume and
SLA reports (US1/US2) already answer the more urgent "how are we doing overall" question; this
adds a per-agent lens on top.

**Independent Test**: Can be fully tested by opening the agent performance report and
confirming, for one agent with a known set of closed tickets, that the tickets-closed count,
average handle time, and SLA compliance percentage shown match what can be manually derived
from that agent's ticket history.

**Acceptance Scenarios**:

1. **Given** multiple agents have closed tickets, **When** a manager opens the agent
   performance report, **Then** they see, per agent, the number of tickets closed, the average
   time to close, and the SLA compliance percentage.
2. **Given** an agent has no closed tickets in the selected period, **When** the report is
   viewed, **Then** that agent appears with zero/empty values rather than being silently
   omitted, or the report clearly states they had no closed tickets.
3. **Given** the manager narrows the report to a specific time period, **When** the report
   recalculates, **Then** only tickets closed within that period count toward each agent's
   figures.

---

### User Story 4 - View CSAT Report (Priority: P2)

A manager wants to see overall customer satisfaction and how it's trending over time, so they
can tell whether service quality is improving or declining.

**Why this priority**: CSAT data only exists once customers actually rate closed tickets
(Phase 7); it's valuable but depends on that data accumulating, and is a narrower signal than
overall volume/SLA health.

**Independent Test**: Can be fully tested by opening the CSAT report and confirming the average
rating and the count of ratings shown match the actual submitted ratings, and that the trend
view groups ratings by period correctly.

**Acceptance Scenarios**:

1. **Given** customers have submitted CSAT ratings on closed tickets, **When** a manager opens
   the CSAT report, **Then** they see the overall average rating and the total number of
   ratings received.
2. **Given** ratings exist across multiple time periods, **When** the manager views the trend
   view, **Then** they see the average rating broken down period-by-period (e.g., by week or
   month), so they can see whether it's improving or declining.
3. **Given** no ratings have been submitted yet, **When** the manager views the CSAT report,
   **Then** it shows a clear "no ratings yet" state rather than an error or a misleading zero
   average.

---

### User Story 5 - Consolidated Management Dashboard (Priority: P1)

A manager wants one page that brings together ticket volume, SLA performance, agent
performance, and CSAT at a glance, instead of navigating to four separate reports.

**Why this priority**: This is the primary way PLAN.md describes managers actually using this
phase's output day-to-day ("one consolidated management dashboard page"); it depends on US1–US4
existing as building blocks, but is the main entry point managers are expected to reach for.

**Independent Test**: Can be fully tested by opening the management dashboard and confirming
all four report sections (volume, SLA, agent performance, CSAT) render correctly with data
consistent with each report's own standalone view, and that a shared time-period selector
updates all sections together.

**Acceptance Scenarios**:

1. **Given** a manager opens the management dashboard, **When** the page loads, **Then** they
   see summary views of ticket volume, SLA performance, agent performance, and CSAT all on one
   page.
2. **Given** the dashboard's shared time-period selector, **When** the manager changes it,
   **Then** all four sections update to reflect the newly selected period.
3. **Given** one section has no data for the selected period (e.g., no CSAT ratings yet),
   **When** the dashboard renders, **Then** that section shows its own "no data" state without
   preventing the other sections from displaying their data.

### Edge Cases

- What happens when a manager selects a custom date range where the start date is after the end
  date? The selection is rejected with a clear validation message; the report keeps showing its
  last valid period.
- How does the system handle a ticket that was reopened and re-closed (Phase 7's CSAT
  re-closure behavior)? SLA and agent performance figures use the ticket's current/most recent
  resolution, consistent with how the ticket's own record already reflects only its latest
  closure state.
- What happens when there are zero tickets in the entire system (fresh environment)? Every
  report shows an explicit empty state, not an error or a misleading zero-based percentage
  (e.g., "0% breached" would be misleading when there's no data at all).
- What happens when an agent has since been deactivated but has historical closed tickets? They
  still appear in the agent performance report for periods where they had activity, so historical
  performance data isn't lost when someone leaves.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a ticket volume report showing ticket counts broken down by
  status, by category, and by priority, filterable by a time period.
- **FR-002**: System MUST provide a SLA performance report showing the percentage of tickets
  meeting vs. breaching their response-time target, the percentage meeting vs. breaching their
  resolution-time target, and the average response and resolution times, filterable by a time
  period.
- **FR-003**: System MUST exclude tickets with no recorded resolution yet from
  resolution-time-based SLA calculations until they are resolved or closed.
- **FR-004**: System MUST provide an agent performance report showing, per agent, the number of
  tickets closed, the average time to close, and the SLA compliance percentage, filterable by a
  time period.
- **FR-005**: System MUST provide a CSAT report showing the overall average rating, the total
  number of ratings, and a period-by-period trend view of average rating.
- **FR-006**: System MUST provide one consolidated management dashboard page presenting summary
  views of ticket volume, SLA performance, agent performance, and CSAT together, with a shared
  time-period selector that updates all sections.
- **FR-007**: System MUST show an explicit "no data" state for any report or dashboard section
  that has no matching data for the selected period, rather than an error or a misleading
  zero-based figure.
- **FR-008**: System MUST reject a custom date-range selection where the start date is after
  the end date, with a clear validation message.
- **FR-009**: Every report and the dashboard MUST be reachable only by an authenticated staff
  user (agents/admins); customers accessing the portal (Phase 7) MUST NOT have access to any
  report.

### Key Entities

- **Report views** *(computed, not new stored data)*: Ticket volume, SLA performance, agent
  performance, and CSAT reports are all derived on demand from existing data — `Ticket`
  (status, category, priority, assignee, response/resolution due times, CSAT fields from Phase
  7), `TicketEvent` (status-change history, used to determine when a ticket was actually
  resolved/closed), and `User` (agent identity). No new persistent entity is introduced by this
  phase.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A manager can find the answer to "how many tickets came in this week, and how are
  they split by priority" in under 30 seconds without leaving the reports area.
- **SC-002**: A manager can determine overall SLA compliance (% met vs. breached) for any
  selected time period without needing to inspect individual tickets.
- **SC-003**: A manager can identify which agent closed the most tickets in a given period, and
  that agent's average handle time, directly from the agent performance report.
- **SC-004**: A manager can see whether customer satisfaction is trending up or down over the
  last several periods at a glance, without manually averaging individual ratings.
- **SC-005**: The consolidated management dashboard fully renders all four report sections for
  the default time period in under 5 seconds on a typical support-team data volume.

## Assumptions

- Report/dashboard access is restricted only to "signed in as staff" (any agent or admin
  account), with no finer-grained role check (e.g., "manager" vs. "agent") — full role-based
  access control is explicitly scoped to Phase 9 (Security & Administration) per PLAN.md, and
  is deferred here rather than pulled forward, per Constitution Principle III.
- "Resolved"/"closed" timestamps for SLA and handle-time calculations are derived from the
  existing `TicketEvent` status-change history (the timestamp of the relevant `status_changed`
  event), since the `Ticket` model itself does not store separate `resolved_at`/`closed_at`
  columns — this avoids adding new schema purely to duplicate data the event log already
  captures.
- "Average time to close" (agent performance) is measured from ticket creation until the
  ticket's closure (using the same event-log-derived closure timestamp as SLA calculations),
  for tickets currently assigned to that agent — not from the moment of assignment, since
  round-robin auto-assignment (Phase 5) does not record which agent it picked in a
  machine-parseable way, only in the event log's human-readable description text.
- Default report time period (when a manager has not made a selection) is the last 30 days,
  matching common reporting-dashboard conventions; a manager can switch to other common presets
  (e.g., last 7 days) or a custom range.
- No report data export (CSV/PDF) or scheduled/emailed reports are included in this phase —
  PLAN.md describes on-screen "table + basic charts," and export/scheduling are not mentioned;
  they can be added later without restructuring this feature if requested.
- Charts are basic visualizations (e.g., bar/line/pie) sufficient to convey the same figures the
  tables already show — no interactive drill-down, no custom chart-building capability.
