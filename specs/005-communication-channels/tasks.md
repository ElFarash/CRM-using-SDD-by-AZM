---
description: "Task list template for feature implementation"
---

# Tasks: Phase 4 — Communication Channels

**Input**: Design documents from `/specs/005-communication-channels/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story. Paths follow the existing web-application layout:
`backend/src/`, `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Phase 1: Setup

**Purpose**: Add the new dependencies, env vars, and frontend directory this phase needs

- [X] T001 Add `aioimaplib` and `aiosmtplib` to `backend/pyproject.toml` dependencies (both async-native, per research.md — never blocking `imaplib`/`smtplib`)
- [X] T002 Add `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_ADDRESS` to `.env.example` (and `.env` with placeholder/test values)
- [X] T003 Create the `frontend/src/features/public/` directory

**Checkpoint**: Dependencies and config scaffolding ready; no Docker Compose service/port changes needed (plan.md).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core model, migration, shared adapter interface, and intake logic every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Create `ChannelMessage` SQLAlchemy model (per data-model.md) in `backend/src/models/channel_message.py`
- [X] T005 Generate the Alembic migration `0005_communication_channels` creating the `channel_messages` table (with the `(channel_type, external_message_id)` unique constraint where not null) and seeding the system user described in data-model.md, and register the new model in `backend/alembic/env.py`'s model-import list, in `backend/alembic/versions/`
- [X] T006 [P] Create `ChannelMessageOut`/list-response schemas per contracts/ticket-thread.md in `backend/src/schemas/channel_message.py`
- [X] T007 [P] Define the `ChannelAdapter` abstract interface (`receive`, `send`, per research.md) in `backend/src/services/channel_adapters/base.py`
- [X] T008 [P] Implement `channel_message_service.py` (`create` with the `(channel_type, external_message_id)` dedup check per FR-007, `list_thread` ordered chronologically) in `backend/src/services/channel_message_service.py` (depends on T004)
- [X] T009 Implement `intake_service.py` — `find_or_create_customer(contact_identifier, name)`, `create_ticket_from_channel(...)` (default category/priority, system-user actor, records the ticket's `created` event), and `append_to_ticket(...)` (reopens `resolved`/`closed` tickets to `in_progress` via the existing `ticket_service.change_status`, per FR-005/research.md) in `backend/src/services/intake_service.py` (depends on T008 and the existing `customer_service`/`ticket_service`)
- [X] T010 [P] Add `channels`, `publicForm`, and thread-related translation keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, adapter interface, and shared intake logic exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Email Creates and Updates Tickets (Priority: P1) 🎯 MVP

**Goal**: Inbound email creates a new ticket (and customer, if unknown) or appends to an
existing conversation, reopening resolved/closed tickets on reply.

**Independent Test**: Send an email from an unknown address, confirm a new ticket/customer;
reply on that thread, confirm it appends instead of duplicating; resolve the ticket and reply
again, confirm it reopens; resend the same email, confirm no duplicate.

### Implementation for User Story 1

- [X] T011 [US1] Implement `EmailAdapter.receive` (parses a raw IMAP message into a normalized draft: sender address, subject, body, `Message-ID`, `In-Reply-To`/`References`) in `backend/src/services/channel_adapters/email_adapter.py` (depends on T007)
- [X] T012 [US1] Implement email thread-matching in `EmailAdapter.receive` — checks `In-Reply-To`/`References` against stored `external_message_id`s, falling back to the `[TCK-<id>]` subject token (research.md) — returning a resolved ticket id hint or `None` in `backend/src/services/channel_adapters/email_adapter.py` (depends on T011, T008)
- [X] T013 [US1] Implement `email_service.py`'s IMAP poll loop (`aioimaplib`, fetches unseen messages every 60s, calls `EmailAdapter.receive` then `intake_service.create_ticket_from_channel`/`append_to_ticket` depending on the thread-match result, marks messages seen) in `backend/src/services/email_service.py` (depends on T009, T012)
- [X] T014 [US1] Start and cleanly stop the poll loop as a background asyncio task in the FastAPI `lifespan` in `backend/src/main.py` (depends on T013)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Agent Replies via Email (Priority: P2)

**Goal**: An agent's reply on an email-linked ticket is delivered as a real email.

**Independent Test**: Send a reply on an email-linked ticket and confirm real delivery (or a
clearly recorded failure) via the reply endpoint's response and stored `ChannelMessage`.

### Implementation for User Story 2

- [X] T015 [US2] Implement `EmailAdapter.send` (`aiosmtplib`, stamps the `[TCK-<id>]` token into the outbound subject per research.md, returns `sent`/`failed`) in `backend/src/services/channel_adapters/email_adapter.py` (depends on T007)
- [X] T016 [US2] Implement `POST /api/tickets/{id}/reply` per contracts/ticket-thread.md — resolves the ticket's channel from its most recent message, dispatches through the matching adapter's `send`, records the outbound `ChannelMessage` via `channel_message_service` — in `backend/src/routers/tickets.py` (depends on T015, T008)
- [X] T017 [P] [US2] Add `replyToTicket` to `frontend/src/features/tickets/api.ts` (depends on T016)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Unified Communication Thread (Priority: P3)

**Goal**: All of a ticket's channel messages display together in one chronological, labeled
thread, with a working reply box.

**Independent Test**: Generate messages on a ticket from two different channels and confirm
they display together, correctly ordered and labeled; confirm the empty state for a ticket with
none.

### Implementation for User Story 3

- [X] T018 [US3] Implement `GET /api/tickets/{id}/thread` per contracts/ticket-thread.md in `backend/src/routers/tickets.py` (depends on T008)
- [X] T019 [P] [US3] Add `getTicketThread` to `frontend/src/features/tickets/api.ts` (depends on T018)
- [X] T020 [US3] Create `ChannelThread` (chronological list with channel/direction labels and a delivery-status indicator, empty state per FR-011, and a reply textarea wired to `replyToTicket` — this subsumes `QuickReplyPicker`'s standalone textarea per research.md) in `frontend/src/features/tickets/ChannelThread.tsx` (depends on T019, T017)
- [X] T021 [US3] Embed `ChannelThread` into `TicketDetailPage`, removing `QuickReplyPicker`'s now-redundant standalone textarea (Quick Reply insertion now targets `ChannelThread`'s reply box) in `frontend/src/features/tickets/TicketDetailPage.tsx` and `frontend/src/features/tickets/QuickReplyPicker.tsx` (depends on T020)

**Checkpoint**: User Stories 1–3 all work independently (quickstart.md Scenario 3).

---

## Phase 6: User Story 4 - Public Web Form Ticket Submission (Priority: P4)

**Goal**: An anonymous visitor submits a support request via a public form and a ticket is
created, with no sign-in.

**Independent Test**: Submit the public form as an anonymous visitor and confirm a new ticket
(and customer, if new) appears; confirm a missing-field submission is rejected client-side.

### Implementation for User Story 4

- [X] T022 [US4] Implement `POST /api/public/tickets` per contracts/public-form.md — **no** `get_current_user` dependency, reuses `intake_service.find_or_create_customer`/`create_ticket_from_channel` with `channel_type="web_form"` and default category/priority — in `backend/src/routers/public.py` (depends on T009)
- [X] T023 [US4] Wire the public router into the FastAPI app in `backend/src/main.py` (depends on T022)
- [X] T024 [P] [US4] Create `frontend/src/features/public/api.ts` (reuses `apiRequest` from `shared/api.ts` with no token argument, per the established pattern) (depends on T003)
- [X] T025 [US4] Create `SupportRequestForm` (name/contact/description fields, client-side validation per FR-013, confirmation-only response with no CRM chrome per FR-014) in `frontend/src/features/public/SupportRequestForm.tsx` (depends on T024)
- [X] T026 [US4] Wire an unauthenticated `/support` route into `frontend/src/app/router.tsx`, outside `<ProtectedRoute>` (depends on T025)

**Checkpoint**: User Stories 1–4 all work independently (quickstart.md Scenario 4).

---

## Phase 7: User Story 5 - Stubbed Channel Intake (WhatsApp, SMS, Live Chat) (Priority: P5)

**Goal**: Inbound webhook payloads for the three stubbed channels create/update tickets like
email; outbound replies on those tickets are logged, never dispatched externally.

**Independent Test**: POST a sample payload to a stub webhook, confirm ticket creation/update;
reply on that ticket, confirm it's recorded as `logged` (visually distinct from `sent`); POST a
malformed payload, confirm clean rejection.

### Implementation for User Story 5

- [X] T027 [P] [US5] Implement `WhatsAppAdapter` (`receive` from the webhook payload shape, `send` as a no-op returning `logged`) in `backend/src/services/channel_adapters/whatsapp_adapter.py` (depends on T007)
- [X] T028 [P] [US5] Implement `SmsAdapter` (same shape as T027) in `backend/src/services/channel_adapters/sms_adapter.py` (depends on T007)
- [X] T029 [P] [US5] Implement `LiveChatAdapter` (same shape as T027) in `backend/src/services/channel_adapters/live_chat_adapter.py` (depends on T007)
- [X] T030 [US5] Implement `POST /api/channels/{channel}/webhook` per contracts/channel-webhooks.md — **no** `get_current_user` dependency, validates the required fields (422 on missing per FR-016), dispatches to the matching adapter and `intake_service` — in `backend/src/routers/channels.py` (depends on T027–T029, T009)
- [X] T031 [US5] Wire the channels router into the FastAPI app in `backend/src/main.py` (depends on T030)
- [X] T032 [US5] Extend the reply endpoint (T016) to dispatch through the matching stub adapter (`logged` status, no external call) when the ticket's channel is WhatsApp/SMS/live-chat, in `backend/src/routers/tickets.py` (depends on T016, T027–T029)
- [X] T033 [US5] Add a visually distinct "logged, not delivered" badge (vs. `sent`) to `ChannelThread` per `delivery_status`, satisfying FR-018 in `frontend/src/features/tickets/ChannelThread.tsx` (depends on T020)

**Checkpoint**: All five user stories are independently functional (quickstart.md Scenario 5).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all five stories

- [X] T034 [P] Document the Phase 4 communication-channel capabilities and required `.env` additions in `README.md`
- [X] T035 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios)
- [X] T036 [P] Verify the public web form and channel webhook endpoints (`backend/src/routers/public.py`, `backend/src/routers/channels.py`) are the *only* new endpoints without `get_current_user`, and that this is the deliberate, documented exception described in plan.md (Constitution VII)
- [X] T037 [P] Verify every new frontend component uses Tailwind classes and routes all user-visible strings through `t()` — no inline `style={{...}}` or hardcoded English left behind, per the established Phase 1–3 corrective

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–7)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP (email inbound alone proves the intake/threading/dedup/reopen mechanics)
- **User Story 2 (P2)**: Builds on US1's `EmailAdapter` file (adds `send` alongside `receive`) but is independently testable via the reply endpoint's response/stored message, even before US3's UI exists
- **User Story 3 (P3)**: Depends on US2's `replyToTicket` API call existing to wire into `ChannelThread`'s reply box; the thread-listing half is independent of US2 and could be tested with US1's inbound messages alone
- **User Story 4 (P4)**: Independent of US2/US3/US5 — only needs Foundational's `intake_service`
- **User Story 5 (P5)**: Independent of US2/US3/US4 for its inbound half (T027–T031); its outbound half (T032) extends US2's reply endpoint, and its thread badge (T033) extends US3's `ChannelThread`

### Parallel Opportunities

- Foundational tasks marked [P] can run in parallel (T006–T008, T010)
- Once Foundational completes, US1's email work and US4's public-form work can proceed fully in
  parallel (neither touches the other's files)
- US5's three adapter stubs (T027–T029) can be built in parallel with each other and with US1's
  email work, converging only on the shared `channel_adapters/base.py` interface
- Within each story, API-client tasks marked [P] can run in parallel with their sibling backend tasks once the backend task they depend on lands

---

## Parallel Example: Foundational Phase

```bash
# Launch in parallel once Setup (T001–T003) is done:
Task: "Create ChannelMessageOut schemas in backend/src/schemas/channel_message.py"
Task: "Define the ChannelAdapter interface in backend/src/services/channel_adapters/base.py"
Task: "Implement channel_message_service.py in backend/src/services/channel_message_service.py"
Task: "Add channels/publicForm translation keys to both locale files"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Email Creates and Updates Tickets)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — tickets can already be created and threaded from real inbound email

### Incremental Delivery

1. Setup + Foundational → foundation ready (schema, adapter interface, intake logic)
2. Add User Story 1 → validate via quickstart.md Scenario 1 (MVP!)
3. Add User Story 2 → validate via quickstart.md Scenario 2
4. Add User Story 3 → validate via quickstart.md Scenario 3
5. Add User Story 4 → validate via quickstart.md Scenario 4
6. Add User Story 5 → validate via quickstart.md Scenario 5
7. Phase 8: Polish, then full `docker compose up` validation of all scenarios together

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No dedicated test tasks were generated (not requested in spec.md); quickstart.md is the
  acceptance mechanism for this phase
- Commit after each task or logical group
- Stop at any checkpoint to validate a story independently
- Per Constitution VIII, no task in this list is "done" until verified running via
  `docker compose up`, not just local non-Docker tooling — including confirming no
  `docker-compose.yml` service/port changes were introduced (per plan.md's explicit constraint)
- Per the Phase 1–3 correctives: reuse `shared/api.ts`, use Tailwind classes and full `t()`
  coverage from the first commit, keep async I/O off blocking paths (the reason `aioimaplib`/
  `aiosmtplib` were chosen over the stdlib equivalents)
