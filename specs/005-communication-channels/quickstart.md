# Phase 4 Quickstart: Communication Channels

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–3
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–3 are deployed and working.
- Add IMAP/SMTP configuration to `.env` (see `.env.example` after this phase's implementation):
  `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
  `SMTP_PASSWORD`, `SMTP_FROM_ADDRESS`. These can point at a real mailbox or a locally-run test
  SMTP/IMAP server — no `docker-compose.yml` change is required either way (research.md).
- After pulling this feature's code, rebuild and restart so the new migration and background
  poller are picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `channel_messages` table exists; backend logs show the email poll loop starting; the
seeded system user exists.

## Scenario 1 — Inbound Email Creates a Ticket (User Story 1 / SC-001, SC-006, SC-007)

1. Send an email to the configured mailbox from an address not already in the CRM, with a
   subject and body describing an issue.
2. Wait up to the poll interval (~60s) and check the Tickets list.
   - **Expected**: a new ticket appears, linked to a newly-created customer using the sender's
     address, within 5 minutes (SC-001).
3. Reply to that same email thread.
   - **Expected**: the reply appears in the same ticket's thread (not a new ticket).
4. Manually move the ticket to "Resolved" (Phase 2 flow), then send another reply on the same
   thread.
   - **Expected**: the ticket reopens to "In Progress" (SC-006).
5. Re-send the exact same inbound email a second time (simulate a provider retry).
   - **Expected**: no duplicate ticket or thread entry is created (SC-007).

## Scenario 2 — Agent Replies via Email (User Story 2 / SC-002)

1. Open the ticket from Scenario 1, use the reply box to send a response.
   - **Expected**: the customer's mailbox receives a real email; the ticket thread shows the
     reply marked `sent` (SC-002).
2. Temporarily misconfigure `SMTP_HOST` to an unreachable address, restart, and attempt another
   reply.
   - **Expected**: the thread shows the reply marked `failed`, not `sent` (FR-009).

## Scenario 3 — Unified Thread (User Story 3 / SC-003)

1. On a ticket that has both an email message (Scenario 1) and a stubbed-channel message
   (Scenario 4 below, run first if needed), open the ticket detail view's thread.
   - **Expected**: both messages appear together, correctly ordered, each labeled with channel
     and direction (SC-003).
2. Open a ticket with no channel messages yet.
   - **Expected**: an explicit empty state (FR-011).

## Scenario 4 — Public Web Form (User Story 4 / SC-004)

1. Without signing in, open `http://localhost:5732/support` and submit name, contact, and
   description.
   - **Expected**: a new ticket (and customer, if new) appears in the system within 1 minute
     (SC-004); the visitor sees only a confirmation, no CRM screen (FR-014).
2. Submit the form again with a field missing.
   - **Expected**: rejected client-side with a clear explanation, no request sent (FR-013).

## Scenario 5 — Stubbed Channel Intake (User Story 5 / SC-005)

1. POST a sample payload to `http://localhost:8002/api/channels/whatsapp/webhook` per
   contracts/channel-webhooks.md.
   - **Expected**: a ticket is created/updated the same way email inbound works.
2. Reply on that ticket from the CRM.
   - **Expected**: the thread shows the reply marked `logged`, visually distinct from a real
     `sent` email (SC-005, FR-018) — confirm no real external message was dispatched (no
     provider call was made, since none is configured).
3. POST a malformed payload (missing a required field) to the same webhook.
   - **Expected**: rejected with `422` and a clear explanation, no ticket created (FR-016).

## Cleanup

```bash
docker compose down
```
