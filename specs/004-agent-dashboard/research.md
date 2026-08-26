# Phase 3 Research: Agent Dashboard

The stack is fixed and already running from Phases 0–2, so research here covers only the new
implementation decisions this feature introduces.

## Dashboard Data Assembly

- **Decision**: A single `GET /api/dashboard` endpoint returns `{ tickets, counts_by_status,
  counts_by_priority }` in one response, computed by `dashboard_service.get_dashboard(session,
  agent_id)`, which reuses `ticket_service.list_tickets(session, assignee_id=agent_id)` for the
  ticket list and does the count aggregation in Python over that same result set.
- **Rationale**: One round trip is simpler for the frontend (POC-first, Constitution II) than
  three separate calls, and reusing `ticket_service.list_tickets` avoids duplicating ticket-
  fetch-with-relations logic. Counting in Python over an already-small per-agent ticket set
  (tens, per plan.md Scale/Scope) is simpler than a second SQL aggregation query and avoids a
  second round trip to the DB.
- **Alternatives considered**: Separate `/api/dashboard/tickets` and `/api/dashboard/counts`
  endpoints — rejected, two round trips for one screen with no independent reuse case; a SQL
  `GROUP BY` count query — rejected as premature optimization at this data scale.

## Customer Info Panel Data Source

- **Decision**: The panel is populated client-side by composing three already-existing
  endpoints — `GET /api/customers/{id}` (Phase 1), `GET /api/customers/{id}/notes` (Phase 1,
  capped to the most recent few client-side), and a **new** `customer_id` query filter added to
  the existing `GET /api/tickets` endpoint (Phase 2) to fetch the customer's other tickets — no
  new backend endpoint is introduced solely for the panel.
- **Rationale**: FR-005/FR-006 only require read access to data that already exists; adding a
  `customer_id` filter to the existing ticket list endpoint is the only backend gap (Phase 2's
  contract didn't anticipate this use case), and it's an additive, backward-compatible change —
  every other data source already exists. This keeps the panel a pure composition of existing
  reads (POC-first, Constitution II) rather than a new bespoke "customer summary" endpoint.
- **Alternatives considered**: A dedicated `GET /api/customers/{id}/dashboard-summary` endpoint
  bundling notes + tickets — rejected as an unnecessary new endpoint duplicating two already-
  working list endpoints.

## Task Model & Ownership

- **Decision**: `Task` has `owner_id` (the creating agent) and nullable `ticket_id`/
  `customer_id` references; `GET /api/tasks` always scopes to the current user's `owner_id`
  server-side — there is no cross-agent task listing endpoint in this phase.
- **Rationale**: FR-007–FR-010 describe a personal task list; server-side scoping (rather than a
  client-side filter on an unscoped list) prevents one agent from ever seeing another's tasks,
  consistent with Constitution VII's security baseline even though full RBAC is still deferred.
- **Alternatives considered**: A shared/team task list — explicitly out of scope per spec.md
  (only "personal" tasks are required); adding a `PATCH` for arbitrary task field edits beyond
  the completion toggle — deferred, FR-009 only requires marking complete/incomplete.

## Internal Ticket Comments vs. TicketEvent

- **Decision**: `TicketComment` is a new, separate table — not a new `event_type` on Phase 2's
  `TicketEvent`. `POST /api/tickets/{id}/comments` and `GET /api/tickets/{id}/comments` are the
  only operations; no edit/delete endpoint exists.
- **Rationale**: `TicketEvent` is a structured, system-generated log of field changes (created/
  status_changed/assigned) — mixing free-form agent discussion into it would blur that
  contract and force every `TicketEvent` consumer to filter comment noise out. A separate
  resource keeps both contracts clean (spec.md Assumptions explicitly calls this out). Omitting
  edit/delete (rather than guarding against it) mirrors the immutability-by-omission pattern
  already used for `CustomerInteraction` (Phase 1) and `TicketEvent` (Phase 2) — simplest POC
  approach that still satisfies "never visible to the customer" without needing a moderation
  workflow.
- **Alternatives considered**: Extending `TicketEvent`'s `event_type` enum with a `comment`
  value — rejected for the reason above; allowing comment edit/delete — deferred as unneeded
  complexity for this phase; no spec requirement calls for it.

## Quick Replies

- **Decision**: `QuickReply` has `owner_id`; `GET /api/quick-replies` scopes to the current
  user, matching the Task ownership pattern. Insertion is a pure frontend action — the picker
  copies the selected reply's `body` text into the reply textarea's local state; no backend
  "insert" endpoint is needed since there is no persisted reply-in-progress concept yet (ticket
  replies to customers arrive with real channels in Phase 4).
- **Rationale**: FR-014/FR-015 only require personal CRUD + client-side text insertion; treating
  insertion as a pure UI action avoids inventing backend state for something that doesn't yet
  have a real "send" destination (that's Phase 4's Communication Channels).
- **Alternatives considered**: A shared/team-visible quick-reply library — explicitly deferred
  per spec.md Assumptions, consistent with Task's personal-only scope.

## Frontend API Client & Styling

- **Decision**: `frontend/src/features/dashboard/api.ts`, `features/tasks/api.ts`, and
  `features/quick-replies/api.ts` all import `apiRequest` from `frontend/src/shared/api.ts`;
  every new component uses Tailwind utility classes and routes every string through `t()` from
  the first commit — a direct continuation of the Phase 1/2 correctives, not a new decision.
- **Rationale**: Consistency with the already-established, twice-reinforced pattern.
- **Alternatives considered**: None — carried forward, not reconsidered.

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
