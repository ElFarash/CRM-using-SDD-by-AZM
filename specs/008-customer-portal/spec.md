# Feature Specification: Customer Portal

**Feature Branch**: `008-customer-portal`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 7: Customer Portal"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Customer signs up and signs in (Priority: P1)

A customer who has contacted support before (or is contacting support for the first time)
creates a portal account using their email and a password, then signs in to reach their
personal portal area, separate from the agent/admin login.

**Why this priority**: Every other portal capability sits behind authentication — without a
working, separate customer identity, no other user story can be built or tested.

**Independent Test**: Can be fully tested by registering a new portal account with an email
and password, signing out, and signing back in — delivers a working, isolated customer
identity distinct from staff accounts.

**Acceptance Scenarios**:

1. **Given** a visitor on the portal sign-up page, **When** they submit a valid email and
   password, **Then** a portal account is created and they are signed in.
2. **Given** an email that already has an existing customer record (from a prior support
   interaction via any channel), **When** that person signs up for the portal with the same
   email, **Then** the new portal account is linked to the existing customer record rather
   than creating a duplicate customer.
3. **Given** a registered portal account, **When** the customer signs in with the correct
   email and password, **Then** they reach their portal home area.
4. **Given** a registered portal account, **When** the customer enters an incorrect password,
   **Then** sign-in is rejected with a clear error and no session is created.
5. **Given** a signed-in customer, **When** they choose to sign out, **Then** their session
   ends and protected portal pages are no longer reachable without signing in again.

---

### User Story 2 - Customer submits and tracks a ticket (Priority: P1)

A signed-in customer submits a new support ticket describing their issue, then later returns
to see a list of all their tickets with current status, and can open any one of them to read
the full conversation thread.

**Why this priority**: Self-service ticket submission and tracking is the core value of the
portal — it is the primary reason a customer would use it instead of emailing or calling.

**Independent Test**: Can be fully tested by signing in, submitting a ticket with a title and
description, confirming it appears in "My Tickets" with status "Open", and opening it to view
the thread — delivers a complete, standalone self-service ticket loop.

**Acceptance Scenarios**:

1. **Given** a signed-in customer, **When** they submit a new ticket with a title and
   description, **Then** a ticket is created, associated with their customer record, and
   appears in their ticket list.
2. **Given** a customer with existing tickets, **When** they open "My Tickets", **Then** they
   see every ticket they have submitted (regardless of the channel it originated from) with
   its current status.
3. **Given** a customer viewing their ticket list, **When** they open one ticket, **Then** they
   see the full message thread for that ticket, including agent replies, in chronological
   order.
4. **Given** a customer viewing an open ticket's thread, **When** they add a reply, **Then**
   the reply is appended to the thread and becomes visible to the assigned agent.
5. **Given** a customer, **When** they view another customer's ticket by guessing or
   manipulating a ticket identifier, **Then** access is denied.

---

### User Story 3 - Customer browses and searches the knowledge base (Priority: P2)

A customer looks for a self-service answer by browsing or searching knowledge base articles
from the portal before (or instead of) submitting a ticket.

**Why this priority**: Deflecting tickets to self-service content reduces agent load, but the
portal remains useful without it (via ticket submission alone), so it ranks below the core
ticket loop.

**Independent Test**: Can be fully tested by searching the portal's knowledge base for a
keyword and confirming matching published articles are returned and readable — delivers
self-service value independent of ticket submission.

**Acceptance Scenarios**:

1. **Given** the portal knowledge base page, **When** a customer searches for a keyword,
   **Then** matching articles are shown, ranked with the best matches first.
2. **Given** the portal knowledge base page, **When** a customer browses without searching,
   **Then** they see a list of available articles they can open to read in full.

---

### User Story 4 - Customer rates their closed ticket (Priority: P3)

When a customer's ticket is closed, they are prompted to leave a 1–5 satisfaction rating and
an optional comment.

**Why this priority**: CSAT feedback is valuable for later reporting (Phase 8) but is not
required for the portal's core self-service loop to function, so it is the lowest-priority
slice.

**Independent Test**: Can be fully tested by closing a ticket (as an agent) and confirming the
signed-in customer who owns that ticket sees a rating prompt on the ticket, submits a rating,
and it is recorded — delivers standalone feedback capture.

**Acceptance Scenarios**:

1. **Given** a customer's ticket has just been closed, **When** the customer opens that ticket
   in the portal, **Then** they are prompted to submit a 1–5 rating and an optional comment.
2. **Given** a customer has already submitted a rating for a closed ticket, **When** they
   revisit that ticket, **Then** they see their previously submitted rating instead of being
   prompted again.
3. **Given** a ticket that is not yet closed, **When** the customer views it, **Then** no
   rating prompt is shown.

### Edge Cases

- What happens when someone tries to sign up for a portal account with an email that already
  has a portal account? Sign-up is rejected with a clear "account already exists" message.
- What happens when a customer's ticket has no replies yet? The thread view shows only the
  original submission with no error.
- What happens when a customer submits a ticket with an empty title or description? The
  submission is rejected client-side and server-side with a validation message.
- What happens when a signed-in customer's session expires mid-use? They are redirected to the
  portal sign-in page and can resume once re-authenticated, without losing unsaved draft input
  where practical.
- How does the system handle a customer submitting more than one rating attempt for the same
  closed ticket (e.g., double-submit)? The second attempt is rejected; the first rating stands.
- What happens if a ticket is reopened after being closed and rated? The existing rating is
  preserved; no new rating prompt appears unless the ticket is closed again, in which case a
  new rating may be submitted for that closure.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow a visitor to create a customer portal account using an email
  address and a password.
- **FR-002**: System MUST authenticate portal accounts separately from staff (agent/admin)
  accounts, using their own credential check and session, while both remain part of the same
  underlying system.
- **FR-003**: When a portal sign-up email matches an existing customer record (created via any
  support channel), the system MUST link the new portal account to that existing customer
  record instead of creating a duplicate.
- **FR-004**: System MUST reject portal sign-up when the email already has a portal account,
  with a clear error message.
- **FR-005**: System MUST allow a signed-in customer to submit a new ticket with a title and
  description, associated with their own customer record.
- **FR-006**: System MUST allow a signed-in customer to view a list of all tickets associated
  with their own customer record, showing each ticket's current status, regardless of which
  channel created it.
- **FR-007**: System MUST allow a signed-in customer to open one of their own tickets and view
  its full message thread in chronological order.
- **FR-008**: System MUST allow a signed-in customer to add a reply to their own open ticket's
  thread, visible to staff.
- **FR-009**: System MUST prevent a signed-in customer from viewing or replying to a ticket
  that does not belong to their own customer record.
- **FR-010**: System MUST allow a signed-in customer to browse and search published knowledge
  base articles from the portal, using the same ranked search behavior as the staff-facing
  knowledge base.
- **FR-011**: System MUST allow a signed-in customer to view the full content of a knowledge
  base article from the portal.
- **FR-012**: System MUST prompt a customer for a 1–5 satisfaction rating (with an optional
  comment) when they view one of their own tickets that has status "closed" and has not yet
  been rated.
- **FR-013**: System MUST record a submitted CSAT rating and comment against the ticket, and
  MUST NOT allow more than one rating submission per ticket closure.
- **FR-014**: System MUST NOT show the CSAT rating prompt for a ticket that is not currently
  closed, or that has already been rated for its current closure.
- **FR-015**: System MUST allow a signed-in customer to sign out, ending their portal session.

### Key Entities

- **Portal Account**: A customer-facing login identity (email + hashed password), distinct
  from staff User accounts, linked one-to-one with a Customer record.
- **Customer** *(existing entity from Phase 1)*: Gains a link to at most one Portal Account.
- **Ticket** *(existing entity from Phase 2)*: Portal-submitted tickets use the same Ticket
  entity as every other channel; no new ticket fields other than what CSAT requires.
- **Ticket Rating (CSAT)**: A 1–5 numeric rating plus an optional free-text comment, linked to
  one Ticket, submitted by the owning customer, at most once per closure.
- **Channel Message** *(existing entity from Phase 4)*: Portal replies are recorded as thread
  messages on a new "portal" channel type, alongside email/WhatsApp/SMS/live-chat/web-form.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new customer can create a portal account and submit their first ticket in
  under 2 minutes without any staff assistance.
- **SC-002**: 100% of tickets a customer submits through the portal are visible in their own
  "My Tickets" list immediately after submission.
- **SC-003**: A customer can never view or act on another customer's ticket, verified across
  all portal ticket-detail and reply actions.
- **SC-004**: At least 90% of knowledge base searches performed in the portal return a
  relevant result within the top 3 matches when a matching article exists.
- **SC-005**: A customer is prompted to rate a closed ticket the first time they view it after
  closure, and never prompted a second time for the same closure.

## Assumptions

- Portal authentication uses email + password (not a magic-link/passwordless flow), reusing
  the project's existing JWT-based auth mechanism (Constitution Principle I) with a separate
  customer-scoped token/role, rather than introducing a new auth technology. This keeps the
  portal consistent with the rest of the system and avoids a POC dependency on reliable
  outbound email delivery for every sign-in (Constitution Principle II, POC-First).
- The portal only exposes the customer's own tickets and knowledge base browsing/search; it
  does not expose customer profile editing, attachments upload, or live chat in this phase —
  those are not called for in PLAN.md's Phase 7 scope and can be added later without
  restructuring this feature.
- Knowledge base articles are all visible/published in this phase (no separate "draft vs.
  published" visibility state exists yet in the Phase 6 data model), so "browse/search KB
  articles" in the portal surfaces the same set of articles staff can already see.
- CSAT rating is a one-time 1–5 scale plus optional comment per ticket closure, matching
  PLAN.md's Phase 7 description ("simple 1–5 rating + comment submitted on ticket close");
  aggregate CSAT reporting/trends are explicitly deferred to Phase 8 (Reports & Management).
- A ticket that is later reopened and re-closed may receive a new rating for that new closure,
  since the customer's experience of that second resolution is a distinct event from the
  first.
