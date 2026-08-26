# Phase 2 Research: Ticket Management

The stack is fixed by the constitution and already running from Phases 0–1, so research here
covers only the new implementation decisions this feature introduces, plus corrective decisions
carried forward from the Phase 1 code review.

## Status Transition Enforcement

- **Decision**: A single `ALLOWED_TRANSITIONS: dict[str, set[str]]` constant in
  `ticket_service.py` maps each status to the statuses it may move to (`open → {in_progress}`,
  `in_progress → {resolved}`, `resolved → {closed, in_progress}`, `closed → {in_progress}`); a
  `change_status()` service function checks membership before applying the change, raising a 409
  otherwise.
- **Rationale**: FR-011/FR-012 need a small, fixed set of legal transitions enforced in exactly
  one place; a plain dict is the simplest POC-first mechanism (Constitution II) — no workflow
  engine, no per-status callback registry.
- **Alternatives considered**: A generic state-machine library — rejected as disproportionate
  for four states and five edges; enforcing transitions only in the frontend — rejected, it must
  be server-enforced since the API is the actual boundary.

## Escalation Flag

- **Decision**: `is_escalated: bool` column on `Ticket`, toggled via its own `PATCH` field,
  completely independent of the status state machine.
- **Rationale**: Spec (FR-013) explicitly requires escalation to be togglable "at any point,
  independent of status" — modeling it as a separate boolean rather than a pseudo-status avoids
  tangling it with the transition table.
- **Alternatives considered**: An "Escalated" status value — rejected, contradicts FR-013's
  explicit independence requirement and the spec's Edge Cases.

## Ticket History (TicketEvent) Writes

- **Decision**: `ticket_event_service.py` exposes `record_event(session, ticket, event_type,
  description, actor_id)`, called from within the same service functions that perform creation/
  status-change/assignment — not via DB triggers, and not via a generic diff-the-whole-row
  mechanism.
- **Rationale**: FR-014 needs one event per meaningful change (creation, status change,
  assignment), each with a human-readable description — writing it explicitly at each call site
  keeps the description accurate and readable, versus inferring it from a raw column diff (POC-
  first, Constitution II). This mirrors the append-only pattern already established for
  `CustomerInteraction` in Phase 1 (no update/delete endpoint exists at all — immutability by
  omission, per that phase's research.md).
- **Alternatives considered**: PostgreSQL trigger-based auditing — rejected as unnecessary
  defense-in-depth for a POC where the API is the only write path (same reasoning as Phase 1's
  interaction-history decision); a generic "audit log" shared across all entities — deferred,
  real cross-entity audit logging is explicitly scoped to Phase 9 by the constitution.

## Category/Priority Deletion Guard

- **Decision**: `ticket_lookup_service.py`'s delete functions run a `SELECT EXISTS(...)` against
  `tickets` for the category/priority id before deleting; if any ticket references it, raise 409
  with a message naming the count of tickets still using it.
- **Rationale**: FR-019 requires blocking deletion of in-use lookup values; an explicit
  existence check is simpler and more predictable than relying on a DB foreign-key `RESTRICT`
  error message (which would leak a raw DB error rather than a clean explanation).
- **Alternatives considered**: DB-level `ON DELETE RESTRICT` with generic error translation —
  works but produces a less specific message; soft-delete/archive instead of hard delete —
  rejected as unneeded complexity for a POC-scale admin list (Constitution II).

## Priority Ordering

- **Decision**: `TicketPriority` gets a `sort_order: int` column (unique), set by the admin when
  creating a priority (default: next available integer); list endpoints order by it.
- **Rationale**: Spec's Key Entities call for priorities to carry "relative ordering... to
  support sorting/comparison" without attaching SLA behavior yet — a plain integer column is the
  simplest mechanism, and it's trivially reusable by a later SLA phase without redesign.
- **Alternatives considered**: Alphabetical ordering only — rejected, doesn't satisfy "Low <
  Medium < High < Urgent" ordering semantics the spec calls out.

## Search/Filter on the Ticket List

- **Decision**: `GET /api/tickets` accepts optional `status`, `priority_id`, `category_id`, and
  `assignee_id` filters (exact match) plus an optional `q` free-text filter matched via `ILIKE`
  against `title`/`description`, using the same `_escape_like()` + `escape="\\"` pattern already
  established in `backend/src/services/customer_service.py`.
- **Rationale**: Corrective from the Phase 1 review — that review found unescaped `ILIKE` calls
  produced false-positive matches on `%`/`_` in user input; this phase reuses the fixed pattern
  from the start rather than reintroducing the bug.
- **Alternatives considered**: No free-text search, filters only — rejected, FR-005's "view a
  list of all tickets" is more usable with at least a basic text filter at even modest ticket
  volN.

## Frontend API Client & Styling

- **Decision**: `frontend/src/features/tickets/api.ts` imports `apiRequest`/`apiDownload` from
  `frontend/src/shared/api.ts` (the module extracted during the Phase 1 review fix) rather than
  redefining a fetch wrapper; every new component uses Tailwind utility classes and routes every
  user-visible string through `useTranslation()`'s `t()` from the first commit, rather than
  inline `style={{...}}` objects or hardcoded English strings added "for now."
- **Rationale**: Both are direct correctives from the Phase 1 code review, which found a third
  duplicated fetch wrapper and multiple hardcoded English strings shipped despite `t()` already
  being imported in the same files. Doing it right from the start avoids repeating that rework.
- **Alternatives considered**: None — this is a direct carry-forward of an already-decided fix,
  not a new design choice.

## Assignment Validation

- **Decision**: `assign_ticket()` looks up the target user by id and checks `is_active`; if the
  user doesn't exist or is inactive, raise 404/409 respectively before writing the assignment.
- **Rationale**: Satisfies FR-009 directly; reuses the existing `User` model's `is_active` flag
  from Phase 0 rather than introducing a new "assignable" concept.
- **Alternatives considered**: A separate "Agent" role/table — rejected, no role system exists
  yet (deferred to Security & Administration phase per spec.md Assumptions); every active user is
  treated as a potential assignee for this phase.

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
