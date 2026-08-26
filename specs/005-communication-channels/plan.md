# Implementation Plan: Phase 4 — Communication Channels

**Branch**: `005-communication-channels` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-communication-channels/spec.md`

## Summary

Let tickets be created and replied to from outside the CRM. A common `ChannelMessage` model and
a shared internal channel-adapter interface back four intake paths: a real email channel
(IMAP-poll inbound, SMTP outbound, subject/header-based threading), a public unauthenticated web
form, and stubbed WhatsApp/SMS/Live-Chat webhook adapters (store inbound, log outbound instead of
calling a real provider). All four funnel through the same create-or-append-ticket logic already
established for Customers (Phase 1) and Tickets (Phase 2), and every channel message — regardless
of source — displays together in one chronological thread on the ticket detail view (Phase 2/3).
No changes to the fixed stack, ports, or `docker-compose.yml` topology (Constitution I, VIII) —
email connects to whatever IMAP/SMTP server is configured via `.env`, real or a locally-run test
server the developer chooses to point at, so no new Compose service is introduced. Kept to the
thinnest working slice per Constitution II: no attachment extraction, no spam/abuse mitigation,
no per-channel permissions.

## Technical Context

**Language/Version**: Python 3.12 (backend, unchanged), TypeScript 5.x (frontend, unchanged)

**Primary Dependencies**: Existing Phase 0–3 stack (FastAPI async, SQLAlchemy 2.0 async,
Alembic, React + Vite + Tailwind + react-i18next, `frontend/src/shared/api.ts`) plus two new
async-native libraries: `aioimaplib` (async IMAP client, inbound polling) and `aiosmtplib`
(async SMTP client, outbound send) — both chosen specifically because Constitution I prohibits
blocking calls on async paths, and the stdlib `imaplib`/`smtplib` are synchronous.

**Storage**: PostgreSQL, extending the existing schema with one new `channel_messages` table.
No changes to existing tables.

**Testing**: pytest + `httpx.AsyncClient` (backend), Vitest + React Testing Library (frontend) —
unchanged.

**Target Platform**: Linux containers via the existing Docker Compose setup (backend :8002,
frontend :5732) — no new services, volumes, or port changes. The email poller runs as a
background asyncio task inside the existing `backend` service (started from the FastAPI
`lifespan`), not a separate process/container.

**Project Type**: Web application (frontend + backend) — extends the existing `backend/` and
`frontend/` trees, plus one new **unauthenticated** public route for the web form.

**Performance Goals**: Not a focus for this POC-first phase beyond the spec's own success
criteria (inbound email visible within 5 minutes — sets the IMAP poll interval; web form ticket
visible within 1 minute, since that path is synchronous, not polled).

**Constraints**: Async-only FastAPI routes and background task (Constitution I — the IMAP poll
loop uses `aioimaplib`, never blocking `imaplib`); all schema changes via Alembic (Constitution
VI); every channel adapter (email/WhatsApp/SMS/live-chat) implements one shared internal
interface so a stubbed channel can be swapped for a real provider without touching ticket/
customer logic (Constitution VI, explicit); layered routers→services→models/schemas structure,
Tailwind + full i18next coverage on the new thread UI and public form (Constitution V, per the
Phase 1–3 correctives); the public web form endpoint is intentionally unauthenticated — it is the
one deliberate exception to "every endpoint requires `get_current_user`," and must be called out
explicitly in review (Constitution VII: no secrets, but this is a scoped, spec-required
exception to the auth-everywhere pattern, not a security gap); no changes to `docker-compose.yml`
service topology or fixed ports (Constitution VIII).

**Scale/Scope**: Same low-tens-of-concurrent-staff-users assumption as prior phases; inbound
volume assumed low (a POC support mailbox, not high-volume production traffic). Scope is: email
inbound (poll + create/append + reopen-on-reply) and outbound (real send), unified thread display,
public web form intake, three stubbed-channel webhooks with logged-only outbound. No attachment
handling, no spam mitigation, no per-channel routing/permissions — all deferred per spec.md
Assumptions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed Technology Stack | FastAPI async, SQLAlchemy async, Alembic, React/Tailwind/i18next all reused. `aioimaplib`/`aiosmtplib` are additive, async-native libraries needed specifically to keep IMAP/SMTP off the blocking-call path the constitution prohibits — not a stack substitution. | PASS |
| II. POC-First | No message queue, no retry/backoff framework for the poller, no attachment pipeline, no CAPTCHA/spam filtering, no per-channel config UI beyond `.env` — one poll loop, one send function per channel, one shared table. | PASS |
| III. Strict Phased Development | This is Phase 4 per PLAN.md; no later-phase work (SLA timers/automation, real WhatsApp/SMS provider integration, RBAC) pulled forward — those stay stubbed/deferred exactly as spec.md states. | PASS |
| IV. Department/Branch First-Class | `ChannelMessage` doesn't need its own department/branch reference — it inherits scope entirely from its parent `Ticket`, which already carries both (Phase 2). | PASS |
| V. Layered Code Organization | Backend: `routers/channels.py` (webhooks + public form), `routers/email.py` or folded into channels → `services/channel_message_service.py`, `services/email_service.py` (IMAP/SMTP), `services/channel_adapters/` (shared interface + one adapter per channel) → `models/channel_message.py` + `schemas/channel_message.py`. Frontend: `features/tickets/ChannelThread.tsx`, new public `features/public/SupportRequestForm.tsx` outside the authenticated shell. | PASS |
| VI. Migration & Adapter Discipline | New `channel_messages` table ships via a new Alembic migration. Every channel (email real, WhatsApp/SMS/live-chat stubbed) implements the same `ChannelAdapter` interface (`receive`, `send`) — the explicit requirement this principle names — so a stub can be replaced by a real provider without touching `ticket_service`/`customer_service`. | PASS |
| VII. Security Baseline | Every agent-facing endpoint keeps `get_current_user`; the public web form route is a deliberate, spec-required, explicitly-documented exception (FR-012); IMAP/SMTP credentials load from `.env`, never hardcoded; audit logging remains correctly deferred to Phase 9. | PASS |
| VIII. Full Containerization | No new services, volumes, or port changes to `docker-compose.yml`; the poller runs inside the existing `backend` container; feature is not "done" until re-verified via `docker compose up`. | PASS |

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/005-communication-channels/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── models/
│   │   └── channel_message.py           # NEW
│   ├── schemas/
│   │   └── channel_message.py           # NEW
│   ├── routers/
│   │   ├── channels.py                  # NEW — stubbed-channel webhooks + reply endpoints
│   │   └── public.py                    # NEW — unauthenticated web form endpoint
│   ├── services/
│   │   ├── channel_message_service.py       # NEW — create/list/dedupe, thread assembly
│   │   ├── email_service.py                 # NEW — IMAP poll loop (aioimaplib) + SMTP send (aiosmtplib)
│   │   ├── intake_service.py                # NEW — shared create-or-append-ticket + find-or-create-customer logic, used by every channel
│   │   └── channel_adapters/
│   │       ├── base.py                      # NEW — ChannelAdapter interface (receive/send)
│   │       ├── email_adapter.py             # NEW
│   │       ├── whatsapp_adapter.py          # NEW (stub)
│   │       ├── sms_adapter.py               # NEW (stub)
│   │       └── live_chat_adapter.py         # NEW (stub)
│   ├── routers/tickets.py               # MODIFIED — add reply-via-channel endpoint, unified thread endpoint
│   └── main.py                          # MODIFIED — register channels/public routers; start/stop email poll task in lifespan
├── alembic/versions/
│   └── 0005_communication_channels.py   # NEW
└── tests/                               # contract/integration tests for new endpoints

frontend/
├── src/
│   ├── features/
│   │   ├── tickets/
│   │   │   ├── api.ts                       # MODIFIED — thread + reply calls
│   │   │   └── ChannelThread.tsx            # NEW — unified thread + reply box (replaces/extends QuickReplyPicker's textarea as the actual send target)
│   │   └── public/                          # NEW — outside the authenticated app shell
│   │       ├── api.ts
│   │       └── SupportRequestForm.tsx
│   ├── locales/{en,ar}/translation.json    # MODIFIED — add channels/public-form keys
│   └── app/router.tsx                      # MODIFIED — add an unauthenticated /support route (outside ProtectedRoute)
```

**Structure Decision**: Extends the existing web-application structure with a `channel_adapters/`
package (the shared-interface requirement from Constitution VI, made explicit as its own
directory rather than folded into `channel_message_service.py`), plus one new unauthenticated
frontend route/feature (`features/public/`) that lives outside `ProtectedRoute` — the first
public-facing screen in the app. No new top-level services in `docker-compose.yml`.

## Complexity Tracking

*No constitution violations — table not needed.*
