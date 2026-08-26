# Phase 0 Research: Customer Portal

No `[NEEDS CLARIFICATION]` markers remained in spec.md (the auth-method question was resolved
via a documented Assumption). This document records the technical decisions made while turning
that spec into an implementable design.

## Decision: Portal account lives on `Customer`, not a separate table

**Decision**: Add `portal_password_hash` (nullable) and `portal_account_created_at` (nullable)
columns directly to the existing `customers` table, instead of creating a `portal_accounts`
table as spec.md's Key Entities section names it.

**Rationale**: The relationship is strictly 1:1, a portal account has no fields or lifecycle
independent of its Customer row, and a `NULL` password hash cleanly represents "no portal
account yet" (mirroring how `Customer.email`/`phone` are already optional). Constitution
Principle II (POC-First) directs against structure that isn't earned by an actual need; a join
table here would only add a mandatory extra query on every portal-auth check.

**Alternatives considered**:
- A dedicated `portal_accounts` table with its own PK and a unique FK to `customers.id` — more
  "textbook," matches spec.md's entity list literally, but adds a join for every auth check and
  every migration touching portal identity, for zero present benefit (no plan to have a
  customer with multiple portal accounts, or a portal account not tied to exactly one customer).
  Rejected as unnecessary structure for a 1:1, no-independent-lifecycle relationship.

## Decision: Customer JWTs share the existing `create_access_token`/`decode_access_token`, with an added `typ` claim

**Decision**: Extend `create_access_token(subject, extra_claims=None)` to merge an optional
extra-claims dict into the JWT payload. Staff tokens continue to omit `typ` (or, for defense in
depth, are stamped `typ: "staff"`); portal/customer tokens are stamped `typ: "customer"`.
`get_current_user` (staff) rejects any token where `typ == "customer"`; a new
`get_current_customer` (portal) requires `typ == "customer"` and looks the subject up in
`customers` instead of `users`.

**Rationale**: Staff and portal accounts are two disjoint identity spaces sharing the same
signing secret (`settings.jwt_secret`) and the same `sub`-is-a-UUID shape. Without a
distinguishing claim, a customer's token would (by cosmic-odds UUID coincidence aside) still be
*attempted* against `get_current_user`, and if `settings.jwt_secret` is ever reused elsewhere,
a token minted for one audience must not be silently accepted by the other. This is a small,
cheap addition that closes a real cross-audience token-confusion gap — in scope under
Constitution Principle VII (Security Baseline), not scope creep.

**Alternatives considered**:
- Two entirely separate JWT secrets (`JWT_SECRET` and `PORTAL_JWT_SECRET`) — stronger
  isolation, but adds a new required `.env` variable and doubles the secret-rotation surface
  for a POC where a `typ` claim already achieves the practical goal. Rejected as more than the
  current need justifies (Constitution II).
- No distinguishing claim at all, relying on the subject UUID simply not matching a row in the
  "wrong" table — rejected because it's an accident of two separate UUID keyspaces, not a
  designed guarantee, and costs nothing to make explicit.

## Decision: Portal tickets/replies reuse the existing channel/adapter machinery via a new `"portal"` channel type

**Decision**: Portal ticket submission calls the same `ticket_service.create_ticket` used by
every other entry point, followed by `channel_message_service.create(..., channel_type="portal",
direction="inbound", actor_id=None)`. Portal replies call the existing
`intake_service.append_to_ticket(session, ticket_id, "portal", body, sender_identifier=<customer
email>, external_message_id=None)`, which already contains the correct "auto-reopen a
resolved/closed ticket back to in_progress on new inbound activity" behavior — no new logic
needed for that. A new `PortalAdapter(ChannelAdapter)` is registered under `"portal"` in
`channel_adapters/registry.py` so that when an agent uses the existing
`POST /api/tickets/{id}/reply` endpoint on a portal-originated ticket, `intake_service.send_reply`
's `get_adapter(last_message.channel_type)` lookup resolves successfully instead of raising
`KeyError`. `PortalAdapter.send()` returns `DeliveryResult(status="logged")` (there is no
external transport to push to — the customer simply sees the new message next time they load
the portal thread), matching the existing stub pattern used by `LiveChatAdapter`/`SmsAdapter`.
`PortalAdapter.receive()` is implemented to satisfy the abstract interface but is never invoked
in practice, because portal-originated messages arrive through the authenticated
`routers/portal.py` endpoints, not a webhook payload — same situation as the pre-existing
`"web_form"` channel type, except `"portal"` *is* registered (unlike `"web_form"`) because
portal tickets need working two-way agent replies, which `"web_form"` tickets do not
necessarily.

**Rationale**: Constitution Principle VI requires every channel to implement the shared
adapter interface, and reusing `ticket_service`/`intake_service`/`channel_message_service`
end-to-end means the "My Tickets" list, thread view, ticket history, dashboard, and SLA/
escalation logic from Phases 2–5 all work for portal tickets automatically, with zero
duplicated ticket-lifecycle code.

**Alternatives considered**:
- A portal-specific ticket-creation/reply code path bypassing the channel-message model —
  rejected: would fragment the "one unified ticket communication thread" property already
  established in Phase 4, and would require duplicating the auto-reopen-on-reply behavior.

## Decision: CSAT fields live on `Ticket`; re-closure clears them to allow a fresh rating

**Decision**: Add `csat_rating` (nullable `SMALLINT`, `CHECK (csat_rating BETWEEN 1 AND 5)`),
`csat_comment` (nullable `TEXT`), and `csat_submitted_at` (nullable `TIMESTAMPTZ`) directly to
`tickets`. The portal ticket-detail response includes these fields so the frontend can decide
whether to show the rating prompt (`status == "closed" AND csat_submitted_at IS NULL`).
`ticket_service.change_status` gains one additional rule: when `new_status == "closed"` and
`old_status != "closed"` and the ticket already has a non-null `csat_submitted_at` (i.e., it was
rated during an earlier closure), reset all three CSAT fields to `NULL` as part of the same
transaction that performs the status change — making the ticket eligible for a new rating for
*this* closure, while a ticket rated once and never reopened keeps its single rating untouched.

**Rationale**: This satisfies every edge case in spec.md with the smallest possible schema: (a)
reopening a rated, closed ticket does not erase the rating (no clearing happens on the
close→other transition, only on other→close), so the value simply persists but is not shown
because the prompt condition also requires `status == "closed"`; (b) re-closing after a reopen
clears the way for a new rating without needing to retain multiple historical ratings, which
spec.md never asked for (only the *current* closure's rating matters, per FR-013/FR-014).

**Alternatives considered**:
- A separate `ticket_ratings` table keyed by ticket + closure sequence number, preserving full
  rating history across multiple close/reopen cycles — rejected as unrequested scope; spec.md's
  success criteria and functional requirements only ever reference "a" rating per current
  closure, not a history of ratings. Revisit if Phase 8 reporting later needs historical CSAT
  trend data per ticket (it will more likely aggregate at the ticket level using whatever the
  latest rating was, which this design already supports).

## Decision: Frontend portal auth is a fully separate context/route tree, not a role branch on the staff `AuthContext`

**Decision**: Add `frontend/src/features/portal/PortalAuthContext.tsx` with its own token
storage key (e.g. `portal_access_token`, distinct from staff's `access_token`), its own
sign-up/sign-in/sign-out flow, and its own protected-route wrapper. Mount portal routes
(`/portal/sign-up`, `/portal/sign-in`, `/portal/*` protected area) in `app/router.tsx` alongside
the existing staff routes, not nested inside them.

**Rationale**: Mirrors the backend's `typ` claim separation — staff and customer sessions must
never be interchangeable in either direction (Constitution VII), and a single shared context
with a `userType` branch would make it easy to accidentally leak a staff-only API call into a
customer session or vice versa as the portal grows. Two independent, small contexts are also
each simpler to reason about than one context with conditional behavior throughout
(Constitution II).

**Alternatives considered**:
- Extending the existing `AuthContext` with a `role: "staff" | "customer"` discriminant —
  rejected: couples two audiences that must stay strictly separate, and complicates every
  existing staff-only consumer of that context with a case it must now rule out.
