# Phase 5 Research: SLA & Automation

## SLA Policy Matching & Default Fallback

- **Decision**: `SlaPolicy` is keyed primarily by `priority_id` (required), with an optional
  `category_id` (nullable) to narrow it to a specific category. Lookup order:
  1. exact `(category_id, priority_id)` match,
  2. priority-only match (`category_id IS NULL`, matching `priority_id`),
  3. a hardcoded fallback constant (8 business hours response / 24 hours resolution) if no
     policy row matches at all.
- **Rationale**: The spec calls for "response-time and resolution-time targets per priority/
  category" but also requires a sensible default when nothing matches exactly (FR-004) — a
  priority-only fallback row (or the hardcoded constant if even that's missing) satisfies both
  without needing a special sentinel/wildcard row type. This is the simplest matching scheme
  that still lets an admin optionally get more specific for one category without forcing them to
  define every category × priority combination up front (Constitution II).
- **Alternatives considered**: Requiring one policy per exact category×priority pair — rejected,
  forces tedious upfront configuration for every combination just to have any SLA at all;
  matching only by category — rejected, priority is the more universally meaningful SLA driver
  in a helpdesk (a "High" ticket should have a tighter target than a "Low" one, regardless of
  category), consistent with how `TicketPriority.sort_order` already models urgency (Phase 2).

## Due-Time Calculation

- **Decision**: `response_due_at = ticket.created_at + policy.response_minutes`,
  `resolution_due_at = ticket.created_at + policy.resolution_minutes` — both anchored to
  `created_at`, recalculated (using the same anchor) whenever priority changes, not extended
  from the moment of the change.
- **Rationale**: Anchoring to `created_at` (not "now" at recalculation time) keeps the semantics
  simple and predictable: a ticket's SLA clock always reflects "how long since it was raised,"
  matching customer expectations set from creation — changing priority should tighten/loosen the
  target relative to when the issue was reported, not restart the clock every time an agent
  adjusts a field (Constitution II — the simpler, more predictable behavior, not a
  configurable "restart vs. extend" policy).
- **Alternatives considered**: Anchoring resolution/response windows to the time of the priority
  change itself — rejected, would let repeated priority edits indefinitely push out a ticket's
  deadline, undermining the SLA's purpose.

## "Breach" Definition (Response vs. Resolution)

- **Decision**: A ticket is in **response breach** when `now > response_due_at` and its status
  is still `open` (i.e., no agent has moved it forward at all). A ticket is in **resolution
  breach** when `now > resolution_due_at` and its status is not `resolved`/`closed`. Both checks
  run in the same escalation pass; either counts as "breached" for FR-011/FR-014 purposes.
- **Rationale**: The existing `Ticket` model (Phase 2) has no explicit "first agent response"
  timestamp, and adding one is out of scope for what this phase asks for. Using "still Open" as
  the proxy for "no response yet" is a reasonable, simple signal — the moment an agent moves a
  ticket to `in_progress`, it's no longer counted as awaiting first response (Constitution II —
  no new response-tracking field needed to satisfy the spec's actual requirements).
- **Alternatives considered**: Adding a `first_responded_at` timestamp to `Ticket` — rejected as
  an unrequested schema/behavior expansion; the spec only requires detecting and acting on
  breaches, not precisely measuring response latency for reporting (that's Reports & Management,
  a later phase).

## Round-Robin Assignment State

- **Decision**: `Department` gains one nullable `last_round_robin_user_id` column. On each
  auto-assignment, `assignment_service` loads the department's active users
  (`User.department_id == ticket.department_id AND User.is_active`) ordered by a stable key
  (`id`), finds the position after `last_round_robin_user_id` in that ordering (wrapping to the
  start if not found or at the end), assigns that user, and updates the column.
- **Rationale**: One column per department is the simplest possible rotation-state storage
  (Constitution II) — no new table, no per-agent counters, no timestamp-based "who's least
  recently assigned" computation. Ordering by `id` (not `created_at`) keeps the "next in line"
  concept stable even if two users were created at the same instant.
- **Alternatives considered**: A dedicated `round_robin_state` table — rejected, unnecessary for
  a single integer-equivalent cursor per department; last-assigned-timestamp-per-agent
  ("assign to whoever was assigned longest ago") — rejected, more complex to reason about and
  query than a simple positional cursor, for equivalent fairness at this scale.

## Scheduled Escalation Mechanism

- **Decision**: A second background asyncio task (alongside Phase 4's email poller), started in
  the same `lifespan`, runs `escalation_service.run_check()` every 5 minutes. Each run queries
  non-resolved/closed, non-escalated tickets past either due time, flags them, records a
  `TicketEvent`, and creates `Notification`(s) — each of these three side effects wrapped so a
  ticket already marked escalated by an earlier successful pass is never revisited (FR-016).
- **Rationale**: Reuses the exact in-process background-task pattern Phase 4 already established
  for a very similar problem (periodic external check) — no new infrastructure, no new
  `docker-compose.yml` service (Constitution VIII), consistent with that phase's own reasoning
  for why an in-process task beat a separate poller process/container.
- **Alternatives considered**: A dedicated scheduler library (e.g., APScheduler) — rejected,
  `asyncio.sleep`-loop is sufficient for one fixed-interval check and avoids a new dependency
  (Constitution II); a database-level cron extension — rejected, adds infrastructure dependency
  the constitution's fixed service list doesn't provide for.

## Idempotency of Escalation (No Double-Notify)

- **Decision**: The escalation query itself filters `WHERE is_escalated = false` — once a
  ticket's `is_escalated` flag flips to `true` (already committed), it's excluded from every
  future pass automatically. No separate "already processed" tracking table is needed.
- **Rationale**: `is_escalated` already exists on `Ticket` (Phase 2) specifically for this
  purpose; reusing it as the idempotency guard is simpler than introducing a new "escalation log"
  table just to track what's been handled (Constitution II) — directly satisfies FR-016/SC-006.
- **Alternatives considered**: A separate `escalation_events` audit table — rejected as
  redundant with the existing `TicketEvent` history (FR-015 already requires recording there)
  plus the `is_escalated` flag itself.

## Notification Delivery (In-App + Email)

- **Decision**: `notification_service.notify(recipient, type, message, ticket_id)` always
  creates the `Notification` row first (guaranteeing FR-019's "email failure must not suppress
  in-app notification"), then attempts an email send via a new `email_service.send_plain_email
  (to, subject, body)` helper — a thin wrapper around Phase 4's existing `aiosmtplib` call,
  factored out of `EmailAdapter.send` so notification emails don't need to go through the
  channel-adapter/`ChannelMessage` machinery built for ticket replies (notifications aren't part
  of a ticket's customer-facing thread).
- **Rationale**: Reusing the proven SMTP send path (Constitution VI's spirit — don't duplicate a
  working integration) while keeping notification email separate from `ChannelMessage` avoids
  polluting the ticket thread with internal alert emails, and avoids forcing notifications
  through channel-adapter registration lookups they don't need.
- **Alternatives considered**: Sending notification emails via `EmailAdapter.send` directly —
  rejected, that method is specifically shaped for ticket-thread replies (ties into
  `ChannelMessage` creation in `intake_service.send_reply`), which doesn't apply here.

## Frontend: Notification Bell Placement

- **Decision**: `NotificationBell` is embedded directly in the authenticated app shell (near
  `LanguageSwitcher`, visible on every protected page), not a separate routed page — it shows an
  unread count and a dropdown list with mark-as-read actions.
- **Rationale**: FR-012/FR-013 describe an always-available "did something happen" indicator,
  which is exactly what a persistent header element (not a page an agent has to navigate to)
  provides — matches how notification bells work in most helpdesk/CRM products, and keeps this
  POC's UI conventional rather than inventing a bespoke pattern.
- **Alternatives considered**: A dedicated `/notifications` page only — rejected as less
  discoverable for "something changed while I wasn't looking," which is the actual use case FR-
  012 describes.

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
