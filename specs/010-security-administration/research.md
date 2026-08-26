# Phase 0 Research: Security & Administration

No `NEEDS CLARIFICATION` markers remain in the Technical Context — this feature reuses the
existing stack end-to-end. The items below are design decisions made to resolve open
questions raised by the spec and by the current codebase's shape (per the Explore report:
no `role` field on `User`, no permission checks anywhere, no audit table, no `is_active` on
any lookup entity).

## Decision: Role storage — many-to-many `user_roles` junction, no `role` column on `users`

**Rationale**: Spec FR-002 requires assigning "one or more roles to a user." A single
`role` string/enum column on `users` cannot represent that without a comma-hack. A
`user_roles(user_id, role_id)` junction table is the standard normalized representation and
matches FR-001's "roles as distinct records" requirement directly.

**Alternatives considered**:
- Single `role_id` FK on `users` — rejected, contradicts FR-002's "one or more roles."
- JSON array of role names on `users` — rejected, no referential integrity, can't cascade a
  role rename/delete, harder to query "who has permission X" efficiently.

## Decision: Permission storage — static, system-seeded `permissions` table, not admin-creatable

**Rationale**: Spec's Key Entities section is explicit: "Permissions are defined by the
system, not created ad hoc by administrators." Permissions map 1:1 to actual protected
operations in code (e.g. `tickets:delete`); letting admins invent new permission codes would
create permissions with no corresponding enforcement point. Permissions are seeded once
(in `seed.py`, alongside the existing admin-user seed) and are otherwise read-only via API.

**Alternatives considered**:
- Fully dynamic permission strings resolved at request time from route metadata — rejected
  as unnecessary indirection for a POC; a flat seeded table is simpler and is exactly what
  FR-001 describes ("a proper table with permission flags").

## Decision: Permission granularity — per-entity CRUD-shaped permissions, one coarse pair for config

**Rationale**: FR-003 requires enforcement "on every protected API route." The simplest
mapping that satisfies this without exploding into dozens of near-duplicate permissions is
one permission per (entity, operation-class) pair for the four audited entities plus
tickets/customers' extra operations spec.md calls out (assign, view-all vs. view-own is
*not* requested by spec.md and is therefore not built — every permission is a flat
allow/deny, not row-level). System configuration (categories, priorities, SLA policies,
canned replies, departments, branches) collapses to two permissions — `config:view` and
`config:manage` — covering all six item types, because spec.md's User Story 3 treats them as
one interchangeable class of admin screens with no requirement that an admin manage
categories but not priorities. This is called out explicitly in plan.md's Scale/Scope as a
documented POC-first simplification, not an oversight.

Seeded permission codes:
`tickets:read`, `tickets:create`, `tickets:update`, `tickets:delete`, `tickets:assign`,
`customers:read`, `customers:create`, `customers:update`, `customers:delete`,
`users:read`, `users:create`, `users:update`, `users:deactivate`,
`kb:read`, `kb:create`, `kb:update`, `kb:delete`,
`tasks:read`, `tasks:manage`,
`reports:view`,
`config:view`, `config:manage`,
`roles:manage`, `audit:view`.

**Alternatives considered**:
- One permission per config item type (12 permissions instead of 2) — rejected as
  disproportionate to what spec.md asks for; can be split later if a real need arises
  (Constitution II).
- Row-level/department-scoped permissions — rejected, not requested by spec.md (FR-011 only
  asks for screen-level read-only vs. full access), and would require a much larger
  authorization model than a POC phase warrants.

## Decision: Default seeded roles — Admin, Supervisor, Agent

**Rationale**: Spec.md's User Story 1 example names exactly these three roles. Admin gets
every permission including `roles:manage` (and FR-005/FR-013's self-lockout protection
applies to it). Supervisor gets everything Agent gets, plus `tasks:manage`, `audit:view`,
`reports:view`, `config:view`, and `users:read`. Agent gets the day-to-day operational set:
`tickets:*` except `delete`, `customers:*` except `delete`, `kb:read`, `tasks:read`,
`config:view`. The existing seeded admin user (`seed_admin_email`/`seed_admin_password`)
is assigned the Admin role on seed, so the system is never bootstrapped into a state with no
usable Admin account.

**Alternatives considered**:
- No seeded roles, admin configures from scratch on first login — rejected, would lock the
  freshly-migrated system out of every permission-gated route (fail-closed, per FR-013) with
  no way in.

## Decision: Fail-closed permission evaluation via a single `require_permission(code)` dependency

**Rationale**: FR-013 requires denying access when a permission check cannot be evaluated.
Implemented as one FastAPI dependency factory, `require_permission(code: str)`, used as
`Depends(require_permission("tickets:delete"))` in place of/alongside the existing
`get_current_user`. It loads the current user's roles → permissions in one query; if the
query fails, the user has zero roles, or the code isn't in the resolved set, it raises
`HTTPException(403)`. There is no separate "evaluation error" path that defaults to allow —
any exception propagates as a 500 (still a denial, never a silent pass-through), and the
dependency never catches-and-allows.

**Alternatives considered**:
- Decorator-based checks inside route bodies — rejected, easy to forget on a new route
  (silently fails open by omission); a dependency declared in the route signature is visible
  at a glance and matches the existing `get_current_user` pattern already used everywhere.
- Middleware-level blanket checks keyed by URL pattern — rejected, FastAPI route-level
  dependencies already give per-operation granularity (e.g. `tickets:read` vs.
  `tickets:delete` on the same resource) that URL-pattern matching can't cleanly express.

## Decision: No session/token caching of permissions — re-resolved every request

**Rationale**: FR-012 requires a role/permission change to take effect without requiring
logout/login. JWTs are not re-issued when roles change, so permissions must not be embedded
in the JWT claims or cached anywhere tied to the token's lifetime — they are computed fresh
from `user_roles`/`role_permissions` on every `require_permission` call. `GET /api/auth/me`
also returns the user's current roles/permissions live (not from a stale claim) so the
frontend UI reflects a change on next page load.

**Alternatives considered**:
- Embed permission list in JWT claims at login — rejected, directly violates FR-012 (a role
  change wouldn't take effect until the token expires/re-logs in, up to
  `jwt_expire_minutes`).
- In-memory per-process cache with short TTL — rejected as unnecessary complexity for POC
  scale (low tens of concurrent users, one extra indexed join query per request is cheap).

## Decision: Audit log is a single flat `audit_log_entries` table, JSON diff column, no partitioning

**Rationale**: Constitution VII scopes audit logging to "tickets, customers, users, and
knowledge-base articles" from Phase 9 onward — matches spec.md FR-006 exactly. A single
table with `entity_type` (enum/string), `entity_id`, `action` (create/update/delete),
`actor_id` (nullable FK, `ON DELETE SET NULL`) + `actor_name_snapshot` (plain string, copied
at write time so the display name survives actor deletion, per Edge Cases), `changes` (JSON:
`{field: {before, after}}`), and `created_at` is sufficient at POC scale and satisfies
FR-006/FR-007 without a generic event-sourcing framework.

**Alternatives considered**:
- Per-entity audit tables (`ticket_audit_log`, `customer_audit_log`, ...) — rejected, four
  near-identical tables vs. one table with an `entity_type` discriminator is pure
  duplication with no query benefit at this scale.
- Reuse/extend the existing `TicketEvent` table for all four entity types — rejected,
  `TicketEvent` is ticket-specific (has `ticket_id`, ticket-specific `event_type` values like
  status transitions) and is itself a *user-facing* ticket timeline feature from Phase 2, not
  a system audit trail; conflating the two would mix display-oriented ticket-history entries
  with compliance-oriented audit entries that also need to cover customers/users/KB.

## Decision: `is_active` soft-deactivation on the six configuration entities, no hard delete

**Rationale**: Spec.md FR-010 and Edge Cases require deactivated items to disappear from new
selection while remaining valid on historical records that already reference them. A
non-null `is_active boolean default true` column on `ticket_categories`, `ticket_priorities`,
`sla_policies`, `quick_replies`, `departments`, `branches` achieves this with a plain filtered
query (`WHERE is_active`) on create/edit selection lists, while existing FKs on
tickets/customers/etc. are untouched and continue to resolve normally.

**Alternatives considered**:
- Hard delete — rejected outright by FR-010 and Edge Cases (would break existing FK
  references / historical display).
- A generic `deleted_at`/soft-delete mixin applied project-wide — rejected as broader than
  this phase's scope; only the six entities spec.md's User Story 3 names get the column.
