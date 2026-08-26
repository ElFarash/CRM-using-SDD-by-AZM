# Feature Specification: Phase 4 — Communication Channels

**Feature Branch**: `005-communication-channels`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 4: Communication Channels"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Email Creates and Updates Tickets (Priority: P1)

A customer emails the support address describing an issue. The system creates a new ticket from
that email (creating a new customer record automatically if the sender isn't already known), and
when the customer or an agent continues that same email conversation, the reply is appended to
the same ticket rather than creating a duplicate.

**Why this priority**: This is the phase's core promise — "tickets can be created ... from
outside the CRM" — and email is the one channel the plan calls "real." Nothing else in this
phase has value without inbound email actually working.

**Independent Test**: Can be fully tested by sending an email to the support address from an
unknown sender and confirming a new ticket and customer are created, then replying to that same
email thread and confirming the reply appends to the same ticket instead of creating a second
one.

**Acceptance Scenarios**:

1. **Given** an email arrives from a sender address not already in the system, **When** it is
   processed, **Then** a new Customer record is created using that address and a new ticket is
   created from the email's subject/body, linked to that customer.
2. **Given** an email arrives from a sender address that matches an existing customer, **When**
   it is processed and doesn't match an ongoing conversation, **Then** a new ticket is created
   and linked to that existing customer (no duplicate customer is created).
3. **Given** a reply arrives that belongs to an already-open email conversation, **When** it is
   processed, **Then** it is appended to the matching existing ticket rather than creating a new
   one.
4. **Given** a reply arrives for a ticket currently in "Resolved" or "Closed" status, **When** it
   is processed, **Then** the ticket reopens to "In Progress" (reusing the existing status
   workflow from Ticket Management).

---

### User Story 2 - Agent Replies via Email (Priority: P2)

An agent working a ticket that originated from (or includes) email writes a reply within the
CRM, and that reply is actually delivered to the customer's email address as a real email.

**Why this priority**: Inbound-only email is half the loop; agents need to actually respond
through the channel the customer used. It depends on User Story 1 already producing
email-linked tickets to reply to.

**Independent Test**: Can be fully tested by writing a reply on an email-linked ticket and
confirming the customer actually receives it as an email (or, in a test environment, that the
outbound send is confirmed via the delivery record), and that the reply appears in the ticket's
thread.

**Acceptance Scenarios**:

1. **Given** an agent is viewing an email-linked ticket, **When** they send a reply, **Then**
   it is delivered as a real email to the customer's known address.
2. **Given** a reply has been sent, **When** the agent views the ticket, **Then** the sent
   message appears in the ticket's communication thread marked as an outbound email.
3. **Given** an outbound email fails to send (e.g., invalid address), **When** the agent views
   the ticket, **Then** the failure is clearly indicated rather than silently appearing as sent.

---

### User Story 3 - Unified Communication Thread (Priority: P3)

An agent viewing a ticket sees every channel message related to it — regardless of which
channel it came in on — in a single chronological thread, so they don't have to check multiple
places to understand the full conversation history.

**Why this priority**: This makes the multi-channel data from other stories actually usable in
one place; it's a read-only view that depends on messages existing from Stories 1/2/4/5 but adds
no new intake capability of its own.

**Independent Test**: Can be fully tested by generating messages on a ticket from at least two
different channels and confirming they display together, correctly ordered, each labeled with
its channel and direction (inbound/outbound).

**Acceptance Scenarios**:

1. **Given** a ticket has messages from more than one channel, **When** an agent opens the
   ticket, **Then** all messages appear together in one thread, ordered by when they occurred.
2. **Given** a thread entry, **When** an agent views it, **Then** they can tell which channel it
   came through and whether it was inbound (from the customer) or outbound (from an agent).
3. **Given** a ticket has no channel messages yet, **When** an agent views its thread, **Then**
   they see a clear empty state rather than an error.

---

### User Story 4 - Public Web Form Ticket Submission (Priority: P4)

A visitor to the organization's public-facing support page fills out a simple form (name,
contact detail, description of their issue) and submits it — without needing an account or
signing in — and a ticket is created from that submission.

**Why this priority**: This is a second real intake path but is simpler and more contained than
email (no threading, no reply-matching); it's valuable on its own without depending on any other
story in this phase.

**Independent Test**: Can be fully tested by submitting the public form as an anonymous visitor
and confirming a new ticket (and customer, if the contact detail is new) appears in the system.

**Acceptance Scenarios**:

1. **Given** an anonymous visitor fills in name, a contact detail, and a description, **When**
   they submit the form, **Then** a new ticket is created (with a new customer record if the
   contact detail doesn't match an existing one).
2. **Given** the visitor omits a required field, **When** they attempt to submit, **Then** the
   form rejects the submission and explains what's missing, without contacting the server.
3. **Given** a submission succeeds, **When** the visitor sees the confirmation, **Then** they are
   not shown any internal CRM screens or required to sign in at any point.

---

### User Story 5 - Stubbed Channel Intake (WhatsApp, SMS, Live Chat) (Priority: P5)

An inbound message arrives via a WhatsApp, SMS, or Live Chat webhook and is stored and shown on
the appropriate ticket, exactly like email and the web form. Since no real provider is
integrated for these channels yet, an agent's reply on one of these tickets is recorded as sent
in the thread without actually contacting an external messaging service.

**Why this priority**: This proves the multi-channel architecture holds for channels beyond
email without requiring a real, paid, external provider integration yet — the smallest-value,
most infrastructure-only piece of this phase, explicitly built as a placeholder for later
provider integration.

**Independent Test**: Can be fully tested by posting a sample payload to one of the channel
webhook endpoints and confirming it creates/updates a ticket and appears in the thread, then
sending a reply from that ticket and confirming it's recorded as sent without any real external
message being dispatched.

**Acceptance Scenarios**:

1. **Given** a webhook endpoint for one of these channels receives a valid inbound payload,
   **When** it is processed, **Then** it creates or updates a ticket the same way email inbound
   does (new ticket for unknown conversations, appended for ongoing ones).
2. **Given** an agent replies on a ticket linked to one of these channels, **When** they send
   the reply, **Then** it is recorded as sent in the ticket's thread, clearly marked as a logged
   (not actually delivered) message.
3. **Given** a webhook receives a malformed or unrecognized payload, **When** it is processed,
   **Then** the endpoint rejects it cleanly with an explanation rather than crashing or silently
   dropping it.

---

### Edge Cases

- What happens when the same inbound email is delivered twice (e.g., a provider retry)? The
  system must not create a duplicate ticket or duplicate thread entry for the same message.
- How does the system handle an inbound email with no readable body text (e.g.,
  attachment-only)? A ticket/thread entry must still be created, with the description reasonably
  reflecting that no text content was found, rather than failing silently.
- What happens when a public web form submission is attempted with a description but no name or
  contact detail? It must be rejected client-side with a clear explanation of what's missing.
- How does the system handle a stubbed-channel webhook payload that references a conversation
  that doesn't exist yet? It must create a new ticket/customer for it, exactly like a first-time
  email.
- What happens if an outbound email send fails after the agent has already seen "sent" in the
  UI? The thread entry must reflect the actual failure state so the agent isn't misled into
  thinking the customer received a reply that never arrived.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST create a new ticket when an inbound email doesn't match an existing
  conversation thread.
- **FR-002**: System MUST append an inbound email to its matching existing ticket when it
  belongs to an ongoing conversation thread, rather than creating a duplicate ticket.
- **FR-003**: System MUST automatically create a new Customer record when an inbound email's
  sender address doesn't match any existing customer.
- **FR-004**: System MUST link an inbound email's ticket to the existing Customer record when
  the sender's address matches one already in the system.
- **FR-005**: System MUST reopen a ticket to "In Progress" when a new inbound message (any
  channel) arrives for a ticket currently "Resolved" or "Closed."
- **FR-006**: System MUST record every inbound and outbound channel message against its ticket,
  capturing channel type, direction (inbound/outbound), and timestamp.
- **FR-007**: System MUST NOT create a duplicate ticket or thread entry when the same inbound
  message is received more than once.
- **FR-008**: System MUST allow an agent to send a reply on an email-linked ticket, and that
  reply MUST be delivered as a real email to the customer's address.
- **FR-009**: System MUST clearly indicate in the thread when an outbound email failed to send,
  rather than presenting it as successfully sent.
- **FR-010**: System MUST display all of a ticket's channel messages together in a single
  chronological thread, each labeled with its channel type and direction.
- **FR-011**: System MUST show a clear empty state on a ticket's thread when it has no channel
  messages yet.
- **FR-012**: System MUST provide a public web form, reachable without signing in, that collects
  at minimum a name, a contact detail, and a description.
- **FR-013**: System MUST reject a public web form submission missing any required field, with a
  clear explanation, before any ticket is created.
- **FR-014**: A successful public web form submission MUST create a ticket and, if needed, a new
  Customer record (matched/created the same way inbound email does), without requiring the
  visitor to sign in or view any internal CRM screen.
- **FR-015**: System MUST provide one webhook endpoint per stubbed channel (WhatsApp, SMS, Live
  Chat) that accepts an inbound message payload and creates/updates a ticket the same way
  inbound email does.
- **FR-016**: System MUST reject a malformed or unrecognized stubbed-channel webhook payload
  cleanly, with an explanation, rather than crashing.
- **FR-017**: System MUST allow an agent to send a reply on a stubbed-channel ticket, recording
  it as sent in the thread without contacting any real external messaging service.
- **FR-018**: System MUST visually distinguish, in the thread, messages that were actually
  delivered externally (email) from messages that were only logged (stubbed channels).

### Key Entities

- **Channel Message**: A single inbound or outbound communication tied to a ticket. Key
  attributes: channel type (email, WhatsApp, SMS, live chat, web form), direction (inbound/
  outbound), reference to the Ticket, raw content/payload, delivery status (e.g., sent,
  delivered, logged-only, failed), sent/received timestamp.
- **Customer** (extended usage, not new): inbound channels may create a Customer record
  automatically (Phase 1 entity) when a sender/contact detail doesn't match an existing one.
- **Ticket** (extended usage, not new): inbound channels may create a Ticket automatically
  (Phase 2 entity), and channel-triggered reopening reuses the existing status workflow.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An inbound email results in a visible, correctly-linked ticket within 5 minutes of
  being received by the system.
- **SC-002**: 100% of agent email replies are actually delivered to the customer's address (or
  clearly marked failed if delivery fails) — never silently lost.
- **SC-003**: 100% of a ticket's channel messages, across all channels used on it, appear
  together in the correct chronological order in its thread.
- **SC-004**: A visitor can submit the public web form and have a resulting ticket appear in the
  system within 1 minute, without ever creating an account.
- **SC-005**: 100% of stubbed-channel (WhatsApp/SMS/Live Chat) outbound replies are recorded as
  sent in the thread with zero real external messages dispatched.
- **SC-006**: 100% of inbound replies (any channel) received against a Resolved/Closed ticket
  correctly reopen it to "In Progress."
- **SC-007**: Repeated delivery of the same inbound message never results in more than one
  ticket or thread entry for it, verified across all channels.

## Assumptions

- Email is the only channel with a real provider integration in this phase, per the project
  plan; WhatsApp, SMS, and Live Chat are explicitly stubbed — their webhook intake and thread
  display work exactly like a real channel, but outbound sends are logged, not dispatched to any
  external service.
- Each channel's inbound/outbound handling shares a common internal shape (the Channel Message
  entity) so a stubbed channel can be swapped for a real provider later without changing how
  tickets or customers are created or displayed — this is an internal design goal carried over
  from the project plan, not a directly user-observable behavior, so it isn't stated as its own
  acceptance scenario.
- Thread/ticket matching for inbound email uses whatever conversation-identifying information is
  available in the message (e.g., subject line and prior message references) — the precise
  matching mechanism is an implementation detail left to the planning phase.
- No CAPTCHA, rate limiting, or spam filtering is required for the public web form in this
  phase; abuse mitigation is out of scope for this POC-first pass and can be added later without
  changing the ticket-creation contract.
- Attachments on inbound channel messages are out of scope for this phase — only text content is
  processed; email/message attachments may be present in the raw payload but are not extracted
  or displayed as first-class ticket attachments (that remains Phase 1's customer-attachment
  mechanism, not extended here).
- Any authenticated agent may reply on any channel-linked ticket in this phase — no per-channel
  or per-department routing/permission restriction is enforced yet, consistent with earlier
  phases' deferral of fine-grained access control to the Security & Administration phase.
