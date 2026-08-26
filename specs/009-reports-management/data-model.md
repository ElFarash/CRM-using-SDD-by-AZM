# Phase 1 Data Model: Reports & Management

No new tables, no schema changes. This phase reads existing entities and computes derived
values on demand.

## Source entities (existing, unmodified)

| Entity | Fields used | Purpose in reports |
|---|---|---|
| `Ticket` | `id`, `status`, `category_id`, `priority_id`, `assignee_id`, `created_at`, `response_due_at`, `resolution_due_at`, `csat_rating`, `csat_submitted_at` | Volume counts, SLA due-time comparison, agent grouping, CSAT source |
| `TicketEvent` | `ticket_id`, `event_type` (`"status_changed"`), `description`, `created_at` | Derives "when did this ticket leave `open`" and "when did this ticket last reach `resolved`/`closed`" — see research.md |
| `User` | `id`, `full_name`, `is_active` | Agent identity in the agent performance report (Edge Cases: deactivated agents with historical tickets still appear) |
| `TicketCategory` | `id`, `name` | Volume-by-category labels |
| `TicketPriority` | `id`, `name` | Volume-by-priority labels |

## Derived values (computed per request, not stored)

### `left_open_at` (per ticket)

Earliest `TicketEvent` row where `event_type = 'status_changed'` and `description` ends with
`'to in_progress.'`, for that `ticket_id`. `NULL` if the ticket has never left `open`.

### `resolved_or_closed_at` (per ticket)

Latest `TicketEvent` row where `event_type = 'status_changed'` and `description` ends with
`'to resolved.'` or `'to closed.'`, for that `ticket_id`. "Latest" so a reopened-then-reclosed
ticket's current closure timestamp is used (research.md). `NULL` if the ticket has never been
resolved or closed.

### Response SLA state (per ticket, within the selected period)

- **Met**: `left_open_at IS NOT NULL AND left_open_at <= response_due_at`
- **Breached**: `left_open_at IS NULL AND now() > response_due_at`, OR
  `left_open_at IS NOT NULL AND left_open_at > response_due_at`
- **Undetermined (excluded)**: `left_open_at IS NULL AND now() <= response_due_at` (still
  within its window, no verdict yet — FR-003's principle applied to response as well as
  resolution)

### Resolution SLA state (per ticket, within the selected period)

Same shape as response, substituting `resolved_or_closed_at`/`resolution_due_at` for
`left_open_at`/`response_due_at`. Explicitly required by FR-003.

### `handle_time_minutes` (per closed ticket, per agent report)

`resolved_or_closed_at - created_at`, in minutes. Only computed for tickets where
`status = 'closed'` and `resolved_or_closed_at IS NOT NULL`.

## Report response shapes

### Ticket Volume Report

```text
{
  period: { from: date, to: date },
  total: integer,
  by_status: { open: int, in_progress: int, resolved: int, closed: int },
  by_category: [ { category_id, name, count } ],
  by_priority: [ { priority_id, name, count } ],
}
```
Filtered by `Ticket.created_at` within `[from, to]` (FR-001). Empty period → all counts zero,
rendered as an explicit empty state by the frontend (FR-007), not inferred from a zero total
alone (a real zero-ticket period is valid data, distinguished from "endpoint returned nothing"
only at the UI layer's "no tickets in this period" copy — the API always returns the shape
above, just with zeros).

### SLA Performance Report

```text
{
  period: { from: date, to: date },
  response: { met: int, breached: int, undetermined: int, met_pct: float, avg_minutes: float | null },
  resolution: { met: int, breached: int, undetermined: int, met_pct: float, avg_minutes: float | null },
}
```
`met_pct` is `met / (met + breached)` (undetermined tickets excluded from the denominator, per
FR-003). `avg_minutes` is the average of `handle_time_minutes`-equivalent gap (due-time gap is
not what's averaged — the *actual* response/resolution gap: `left_open_at - created_at` /
`resolved_or_closed_at - created_at`) across **met** tickets only; `null` when there are zero
met tickets in the period (FR-007's "no misleading zero-based figure").

### Agent Performance Report

```text
{
  period: { from: date, to: date },
  agents: [
    {
      agent_id, agent_name, is_active,
      tickets_closed: int,
      avg_handle_time_minutes: float | null,
      sla_compliance_pct: float | null,
    }
  ],
}
```
One row per agent who has at least one ticket currently assigned to them (active or not, per
Edge Cases); an agent with zero closed tickets in the period shows `tickets_closed: 0`,
`avg_handle_time_minutes: null`, `sla_compliance_pct: null` rather than being omitted (FR-004's
acceptance scenario 2). `sla_compliance_pct` uses the same resolution met/breached logic as the
SLA report, scoped to that agent's tickets.

### CSAT Report

```text
{
  period: { from: date, to: date },
  average_rating: float | null,
  total_ratings: int,
  trend: [ { period_label: string, average_rating: float, count: int } ],
}
```
Filtered by `Ticket.csat_submitted_at` within `[from, to]`. `average_rating`/`total_ratings`
`null`/`0` and `trend: []` when no ratings exist in the period — explicit empty state (FR-007).
Trend groups by calendar week (default) using `date_trunc('week', csat_submitted_at)`.
