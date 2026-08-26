# Contract: Reports API

Base path: `/api/reports`. Every endpoint requires a valid staff bearer token
(`get_current_user`, per FR-009) — no report is reachable by a portal customer token.

Every endpoint accepts the same two optional query params:

- `from` (date, `YYYY-MM-DD`) — inclusive start of the period. Defaults to 30 days before
  today (spec.md Assumptions).
- `to` (date, `YYYY-MM-DD`) — inclusive end of the period. Defaults to today.

**Response 422**: `from` is after `to` (FR-008): `{ "detail": "'from' date must not be after 'to' date." }`

## GET /api/reports/ticket-volume

Ticket counts by status, category, and priority for the period (FR-001).

**Response 200**:
```json
{
  "period": { "from": "2026-08-01", "to": "2026-08-25" },
  "total": 42,
  "by_status": { "open": 10, "in_progress": 15, "resolved": 8, "closed": 9 },
  "by_category": [ { "category_id": "uuid", "name": "Billing", "count": 12 } ],
  "by_priority": [ { "priority_id": "uuid", "name": "High", "count": 5 } ]
}
```
`total: 0` with all sub-breakdowns empty/zero when nothing matches the period — the frontend
renders this as an explicit "no tickets in this period" state (FR-007).

## GET /api/reports/sla-performance

Response/resolution SLA met-vs-breached percentages and average times (FR-002, FR-003).

**Response 200**:
```json
{
  "period": { "from": "2026-08-01", "to": "2026-08-25" },
  "response": {
    "met": 30, "breached": 4, "undetermined": 2,
    "met_pct": 88.24, "avg_minutes": 42.5
  },
  "resolution": {
    "met": 25, "breached": 6, "undetermined": 5,
    "met_pct": 80.65, "avg_minutes": 310.2
  }
}
```
`met_pct`/`avg_minutes` are `null` when the relevant `met + breached` count is zero (FR-007) —
distinct from `0.0`, which would misleadingly imply "100% breached."

## GET /api/reports/agent-performance

Per-agent tickets-closed, average handle time, and SLA compliance (FR-004).

**Response 200**:
```json
{
  "period": { "from": "2026-08-01", "to": "2026-08-25" },
  "agents": [
    {
      "agent_id": "uuid", "agent_name": "Jane Agent", "is_active": true,
      "tickets_closed": 12, "avg_handle_time_minutes": 245.7, "sla_compliance_pct": 91.6
    },
    {
      "agent_id": "uuid", "agent_name": "Former Agent", "is_active": false,
      "tickets_closed": 0, "avg_handle_time_minutes": null, "sla_compliance_pct": null
    }
  ]
}
```
An agent with zero closed tickets in the period still appears (FR-004 acceptance scenario 2),
with `null` averages rather than being omitted.

## GET /api/reports/csat

Overall average rating, total ratings, and a period-by-period trend (FR-005).

**Response 200**:
```json
{
  "period": { "from": "2026-08-01", "to": "2026-08-25" },
  "average_rating": 4.2,
  "total_ratings": 18,
  "trend": [
    { "period_label": "2026-08-04", "average_rating": 3.8, "count": 5 },
    { "period_label": "2026-08-11", "average_rating": 4.4, "count": 7 },
    { "period_label": "2026-08-18", "average_rating": 4.3, "count": 6 }
  ]
}
```
`average_rating: null`, `total_ratings: 0`, `trend: []` when no ratings exist in the period —
the frontend shows a "no ratings yet" state, not a misleading `0` average (FR-007).
`period_label` is the ISO date of the start of each calendar week in the range.
