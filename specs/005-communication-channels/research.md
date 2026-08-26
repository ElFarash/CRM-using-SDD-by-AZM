# Phase 4 Research: Communication Channels

## Shared Channel Adapter Interface

- **Decision**: `backend/src/services/channel_adapters/base.py` defines an abstract
  `ChannelAdapter` with two async methods: `receive(raw_payload) -> ChannelMessageDraft`
  (normalizes a provider-specific inbound payload into a common shape: sender identifier,
  conversation identifier, body text, external message id) and `send(ticket, body) ->
  DeliveryResult` (attempts delivery, returns a status + optional external id). `EmailAdapter`
  implements both against real IMAP/SMTP; `WhatsAppAdapter`/`SmsAdapter`/`LiveChatAdapter`
  implement `receive` from their webhook payload shape and implement `send` as a no-op that
  just returns a `logged` status.
- **Rationale**: This is Constitution VI's explicit requirement — "every new channel/
  integration adapter implements a shared internal interface so providers can be swapped
  without touching core ticket/customer logic." A thin interface with two methods is the
  simplest POC-first shape (Constitution II) that still lets `intake_service.py` and
  `channel_message_service.py` be written once against `ChannelAdapter`, never against a
  specific channel.
- **Alternatives considered**: No shared interface, one bespoke handler function per channel —
  rejected, directly violates Constitution VI; a heavier plugin-registry system with dynamic
  adapter discovery — rejected as premature configurability for four fixed, known channels
  (Constitution II).

## Email Inbound: IMAP Poll, Not Webhook

- **Decision**: A background asyncio task, started in `main.py`'s `lifespan` alongside the
  existing seed step, polls the configured IMAP mailbox every 60 seconds using `aioimaplib`
  (truly async — never blocking the event loop, per Constitution I and the Phase 1 review's
  blocking-I/O finding). Each poll fetches unseen messages, hands each to
  `EmailAdapter.receive`, then `intake_service.process_inbound(...)`, then marks it seen.
- **Rationale**: A webhook (e.g., a provider's inbound-parse endpoint) requires a publicly
  reachable URL, which a local/Docker-Compose POC environment doesn't have without extra
  tunneling infrastructure the constitution doesn't provide for. IMAP polling works against any
  standard mailbox — a real one or a local test SMTP/IMAP server the developer points `.env` at
  — without touching `docker-compose.yml`'s service list (Constitution VIII forbids
  undiscussed service/port changes). PLAN.md explicitly allows either ("IMAP/webhook"); IMAP is
  the one that fits this project's actual deployment shape.
- **Alternatives considered**: A provider inbound webhook (e.g., SendGrid Inbound Parse) —
  rejected for this phase, needs public ingress not available in the constitution's fixed
  Docker Compose topology; a separate poller process/container — rejected, an in-process
  background task is simpler and the constitution's service list doesn't include one
  (Constitution II, VIII).

## Email Outbound: Async SMTP

- **Decision**: `email_service.send_email(to, subject, body)` uses `aiosmtplib` to send via the
  SMTP server configured in `.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`,
  `SMTP_FROM_ADDRESS`). Outbound subjects include a `[TCK-<short-ticket-id>]` token (see
  Threading below).
- **Rationale**: `aiosmtplib` is async-native, satisfying Constitution I without needing
  `asyncio.to_thread` around a blocking call. Configuring via `.env` (not hardcoding a provider
  SDK) keeps this POC-first and provider-agnostic — the same mechanism works against a real
  transactional provider's SMTP relay or a local test server.
- **Alternatives considered**: A provider-specific SDK (e.g., SendGrid's HTTP API) — rejected,
  ties the "real" channel to one specific paid vendor when plain SMTP already satisfies "sends
  real email" and keeps the adapter swappable to any provider later.

## Email Threading (Create vs. Append)

- **Decision**: Two-layer matching, checked in order: (1) the inbound message's `In-Reply-To`/
  `References` headers are checked against previously stored `ChannelMessage.external_message_id`
  values for an email channel — a hit means "append to that ticket." (2) If no header match, the
  subject line is checked for the `[TCK-<short-ticket-id>]` token this system stamps onto every
  outbound email (Outbound decision above) — a hit means "append to that ticket." If neither
  matches, a new ticket (and customer, if the sender is unknown) is created, per FR-001/FR-003.
- **Rationale**: Message-ID header threading is the most reliable signal when preserved by the
  customer's mail client, but not all clients/replies preserve it faithfully; the subject-token
  fallback (a well-established helpdesk pattern) recovers threading even when headers are
  stripped, without requiring anything from the customer beyond "hit reply." Together they
  satisfy FR-002/FR-007 without needing a more complex conversation-graph mechanism.
- **Alternatives considered**: Header-only matching — rejected, too fragile alone (some replies
  lose References); subject-token-only matching — rejected, loses accuracy when a customer
  changes the subject line, which the header check catches instead. Using both, in order, is
  still a single simple lookup path, not a scoring/ML system (Constitution II).

## Duplicate Delivery Prevention

- **Decision**: Before creating a `ChannelMessage` from any inbound payload, `intake_service`
  checks whether a row already exists with the same `channel_type` + `external_message_id`
  (email's `Message-ID` header; each stub channel's own payload id field). If found, the inbound
  payload is a no-op — no new ticket, customer, or thread entry.
- **Rationale**: Directly satisfies FR-007/SC-007 (no duplicate ticket/thread entry on retry) with
  a single unique-constraint-backed lookup — the simplest reliable idempotency mechanism
  (Constitution II).
- **Alternatives considered**: Content-hash-based dedup (hashing body text) — rejected, less
  precise than an explicit external id and unnecessary since every channel payload already
  carries one.

## Reopening on Reply

- **Decision**: After `intake_service` appends an inbound message to an existing ticket, it
  calls the existing `ticket_service.change_status(ticket_id, "in_progress", actor_id=<system
  user or ticket's current assignee>)` if the ticket's current status is `resolved` or `closed`
  — reusing Phase 2's `ALLOWED_TRANSITIONS` table and event-recording, not a new mechanism.
- **Rationale**: FR-005 requires reopening on reply; Phase 2 already defines
  `resolved`/`closed` → `in_progress` as a legal transition specifically for reopening. Reusing
  it means the reopen shows up correctly in the ticket's existing history timeline for free.
- **Alternatives considered**: A separate "channel-triggered reopen" status/flag — rejected,
  the existing reopen transition already models exactly this outcome; introducing a second
  mechanism would fragment the status model Constitution II tells us to keep simple.
- **Note**: inbound channel events need an "actor" for `ticket_service`'s existing signature
  (which expects an acting `User`). A single seeded system/service account (created once, like
  the Phase 0 admin seed) is used as the actor for all automated channel-triggered changes
  (ticket creation, reopening) — see Data Model.

## Public Web Form (Unauthenticated Endpoint)

- **Decision**: `POST /api/public/tickets` lives outside `get_current_user`, is rate-limit-free
  (per spec.md Assumptions — no abuse mitigation this phase), and funnels through the same
  `intake_service.process_inbound`-style path as other channels, tagged with `channel_type =
  "web_form"`. The frontend route (`/support`) is added outside `<ProtectedRoute>` in the router
  tree — the first unauthenticated screen in the app.
- **Rationale**: FR-012/FR-014 require an unauthenticated path by definition; reusing
  `intake_service` (rather than a bespoke web-form-only code path) means find-or-create-customer
  and ticket-creation logic is written once, satisfying FR-014's "same way inbound email does."
- **Alternatives considered**: A staff-created "on behalf of" ticket flow requiring sign-in —
  rejected, spec explicitly requires no account/sign-in (FR-014, Acceptance Scenario 3).

## Delivery Status Distinction (Real vs. Logged)

- **Decision**: `ChannelMessage.delivery_status` is one of `received` (any inbound), `sent`
  (outbound email, SMTP accepted it), `failed` (outbound email, SMTP rejected/errored), or
  `logged` (outbound on a stubbed channel — recorded, never dispatched). The frontend thread UI
  renders `logged` with a distinct "not actually delivered" badge, satisfying FR-018.
- **Rationale**: A single status field with four fixed values is the simplest way to satisfy
  FR-009 (surface real send failures) and FR-018 (distinguish real delivery from logging) without
  a separate boolean-flag scheme.
- **Alternatives considered**: Two separate booleans (`is_real_channel`, `is_delivered`) —
  rejected, a single enum is easier to render and query than composing two flags.

## Frontend: Reply Box Consolidation

- **Decision**: `ChannelThread.tsx` (new) owns the actual reply-send action (POSTing to the new
  ticket reply endpoint) and subsumes what `QuickReplyPicker` (Phase 3) started as a
  local-only textarea — the Quick Reply picker now inserts into `ChannelThread`'s reply box
  instead of a disconnected one, and sending now really dispatches through the ticket's active
  channel adapter instead of stopping at "text is in a box."
- **Rationale**: Phase 3's `QuickReplyPicker` correctly deferred wiring to a "send" concept
  because "there is no real 'send' destination yet" (Phase 3 research.md) — that destination now
  exists. Consolidating avoids two competing reply boxes on the same ticket detail page.
- **Alternatives considered**: Leaving `QuickReplyPicker`'s textarea as a separate, disconnected
  control and adding a third reply box for real sends — rejected, confusing UI with three
  different "type a reply" areas (quick-reply box, comments box, actual send box).

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
