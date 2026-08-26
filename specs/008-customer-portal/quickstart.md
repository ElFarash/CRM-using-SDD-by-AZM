# Phase 7 Quickstart: Customer Portal

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–6
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–6 are deployed and working.
- After pulling this feature's code, rebuild and restart so the new migration is picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `customers.portal_password_hash`/`portal_account_created_at` and
`tickets.csat_rating`/`csat_comment`/`csat_submitted_at` columns exist.

## Scenario 1 — Sign Up and Sign In (User Story 1 / SC-001)

1. On the portal sign-up page, register with a brand-new email, a name, and a password.
   - **Expected**: account created, immediately signed in, portal home reached.
2. Sign out, then sign in again with that same email/password.
   - **Expected**: signed in successfully.
3. Sign in with the correct email and a wrong password.
   - **Expected**: rejected with a clear error, no session created.
4. As an agent (staff app), create a customer record via a support channel (e.g. the WhatsApp
   webhook stub or a manually-created customer) using a specific email, then sign up for a
   portal account with that same email.
   - **Expected**: no duplicate customer created; the new portal account is linked to the
     existing customer record (FR-003).
5. Attempt to sign up again with an email that already has a portal account.
   - **Expected**: rejected with a clear "account already exists" error (FR-004).

## Scenario 2 — Submit and Track a Ticket (User Story 2 / SC-002, SC-003)

1. Signed in as a portal customer, submit a new ticket with a title and description.
   - **Expected**: ticket created, appears in "My Tickets" with status "Open" (SC-002).
2. Open "My Tickets".
   - **Expected**: every ticket for this customer is listed, regardless of origin channel.
3. Open the submitted ticket.
   - **Expected**: full thread shown, in chronological order, including the original
     description as the first message.
4. As an agent (staff app), reply to that ticket.
   - **Expected**: the reply appears in the portal thread when the customer reloads it.
5. As the customer, reply to the ticket.
   - **Expected**: the reply is appended and visible to the agent in the staff app's thread
     view; if the ticket was resolved/closed, it auto-reopens to "in_progress".
6. Attempt to open a ticket ID belonging to a different customer (by editing the URL).
   - **Expected**: access denied / not found (SC-003, FR-009).
7. Submit a ticket with an empty title or description.
   - **Expected**: rejected client-side and server-side with a validation message.

## Scenario 3 — Browse and Search the Knowledge Base (User Story 3 / SC-004)

1. Open the portal's knowledge base page without searching.
   - **Expected**: a list of available articles is shown, each openable to read in full.
2. Search for a keyword known to match an existing article's title.
   - **Expected**: that article appears, ranked using the same title-first ranking as the
     staff-facing search (SC-004).

## Scenario 4 — Rate a Closed Ticket (User Story 4 / SC-005)

1. As an agent, close one of the customer's tickets from Scenario 2.
2. As the customer, open that ticket in the portal.
   - **Expected**: prompted for a 1–5 rating and an optional comment.
3. Submit a rating of 4 with a comment.
   - **Expected**: rating recorded; revisiting the ticket shows the submitted rating instead of
     the prompt (SC-005).
4. Attempt to submit a second rating for the same ticket (e.g. via a direct API replay).
   - **Expected**: rejected (409); the first rating is unchanged.
5. Open a ticket that is not closed.
   - **Expected**: no rating prompt appears.
6. As an agent, reopen the rated ticket (status away from "closed"), then close it again.
   - **Expected**: the customer is prompted for a new rating on this second closure; the
     original rating is not visible as a leftover/stale value once the new prompt appears.

## Cleanup

```bash
docker compose down
```
