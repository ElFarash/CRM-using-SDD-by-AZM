# Feature Specification: Phase 3 — Agent Dashboard

**Feature Branch**: `004-agent-dashboard`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 3: Agent Dashboard"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - My Tickets Dashboard (Priority: P1)

An agent signs in and lands on a single dashboard screen showing only the tickets assigned to
them, plus at-a-glance counts of their tickets by status and priority, so they know what to work
on without hunting through the full ticket list.

**Why this priority**: This is the phase's stated goal — "an agent has one screen to work from."
Every other capability in this phase enriches that one screen; without it, there is no dashboard
to enrich.

**Independent Test**: Can be fully tested by signing in as an agent with several tickets
assigned, confirming only their tickets appear on the dashboard, and confirming the status/
priority counts match the tickets shown.

**Acceptance Scenarios**:

1. **Given** an agent has tickets assigned to them, **When** they open the dashboard, **Then**
   they see a "My Tickets" list containing only tickets assigned to them, not all tickets in the
   system.
2. **Given** an agent's assigned tickets have a mix of statuses and priorities, **When** they
   view the dashboard, **Then** they see counts of their tickets broken down by status and
   separately by priority.
3. **Given** an agent has no tickets assigned to them yet, **When** they open the dashboard,
   **Then** they see a clear "no tickets assigned" state rather than an error or blank screen.
4. **Given** an agent selects a ticket from their dashboard list, **When** it opens, **Then**
   they land on that ticket's existing detail view (from Phase 2).

---

### User Story 2 - Customer Info Panel in Ticket Detail (Priority: P2)

While working a ticket, an agent sees a panel summarizing the linked customer's key information
(contact details, recent notes, past tickets) directly within the ticket detail view, without
navigating away to the customer's own record.

**Why this priority**: This saves agents from context-switching away from the ticket they're
working, but the ticket detail view is still fully usable without it — it enriches an existing
screen rather than introducing a new one.

**Independent Test**: Can be fully tested by opening a ticket linked to a customer who has notes
and other tickets, and confirming that information is visible in a panel on the ticket detail
view without navigating to the customer record.

**Acceptance Scenarios**:

1. **Given** an agent opens a ticket, **When** the detail view loads, **Then** they see a panel
   showing the linked customer's name and contact details (phone/email/company).
2. **Given** the linked customer has existing notes, **When** the agent views the panel,
   **Then** they see the customer's most recent notes without leaving the ticket.
3. **Given** the linked customer has other tickets besides the one being viewed, **When** the
   agent views the panel, **Then** they see a short list of those other tickets with links to
   open them.
4. **Given** the linked customer has no notes or no other tickets, **When** the agent views the
   panel, **Then** each section shows its own clear empty state rather than an error.

---

### User Story 3 - Tasks & Reminders (Priority: P3)

An agent creates a personal task (e.g., "Follow up with customer Friday") with a due date,
optionally linked to a specific ticket or customer, and sees their open tasks in a checklist they
can mark complete.

**Why this priority**: Tasks help agents track follow-up work but are an independent capability
that doesn't depend on the dashboard's ticket list or the customer panel to function.

**Independent Test**: Can be fully tested by creating a task with a due date, confirming it
appears in the agent's task list, marking it complete, and confirming it's reflected as done.

**Acceptance Scenarios**:

1. **Given** an agent is signed in, **When** they create a task with a title and due date,
   **Then** it appears in their task list as incomplete.
2. **Given** an agent creates a task while viewing a ticket or customer, **When** they save it
   with that link, **Then** the task records the association and it's visible from the task
   list.
3. **Given** an agent has open tasks, **When** they check a task's completion checkbox, **Then**
   it's marked complete and reflected as such in the list.
4. **Given** an agent has no tasks yet, **When** they view their task list, **Then** they see a
   clear "no tasks yet" state rather than an error or blank screen.

---

### User Story 4 - Internal Team Collaboration (Priority: P4)

An agent adds an internal-only comment to a ticket — visible to other agents but never to the
customer — to coordinate with colleagues, optionally @mentioning a teammate by name as plain
text within the comment.

**Why this priority**: Collaboration is valuable but the ticket workflow already functions
without it (customer-facing history exists from Phase 2); this adds an agent-only communication
layer on top.

**Independent Test**: Can be fully tested by adding an internal comment to a ticket, confirming
it's visible in the ticket's internal comments area attributed to its author, and confirming it
is clearly distinguished from the customer-facing ticket history.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a ticket, **When** they add an internal comment, **Then** it
   appears in the ticket's internal comments area with their name and a timestamp.
2. **Given** an agent types "@" followed by a colleague's name in a comment, **When** they save
   it, **Then** the mention is stored and displayed as part of the comment text (no notification
   is sent — that capability arrives in a later phase).
3. **Given** a ticket has internal comments, **When** any agent views the ticket, **Then** those
   comments are clearly presented as internal-only and separate from the customer-visible ticket
   history.
4. **Given** a ticket has no internal comments yet, **When** an agent views that section,
   **Then** they see a clear empty state rather than an error.

---

### User Story 5 - Quick Replies (Priority: P5)

An agent maintains a personal or shared list of canned response templates (e.g., "Thanks for
reaching out, we're looking into this") and inserts one into a ticket reply box with one action,
rather than retyping common responses.

**Why this priority**: This is the smallest convenience feature in this phase — useful once
there's an established set of common responses, but not required for any other capability here
to work.

**Independent Test**: Can be fully tested by creating a quick reply template, then inserting it
into a ticket's reply box from a ticket detail view and confirming the text appears there ready
to send.

**Acceptance Scenarios**:

1. **Given** an agent is signed in, **When** they create a quick reply with a title and body
   text, **Then** it appears in their list of available quick replies.
2. **Given** at least one quick reply exists, **When** an agent is composing a reply on a ticket
   and selects that quick reply, **Then** its text is inserted into the reply box, ready to edit
   before sending.
3. **Given** an agent no longer needs a quick reply, **When** they remove it, **Then** it no
   longer appears in the list or insertion menu.
4. **Given** no quick replies exist yet, **When** an agent looks for one to insert, **Then** they
   see a clear "no quick replies yet" state guiding them to create one.

---

### Edge Cases

- What happens when an agent's dashboard is opened before they have any tickets, tasks, or
  quick replies at all? Each independent section must show its own empty state; the dashboard as
  a whole must never error or render blank.
- How does the customer info panel behave if the ticket's linked customer record was later
  edited or has minimal data (e.g., no phone, no company)? The panel must show what's available
  and clearly indicate missing fields rather than erroring.
- What happens when an agent creates a task with a due date in the past? The system must still
  accept it (agents may be logging overdue follow-ups) and visually indicate it's overdue.
- How does the system handle an @mention of a name that doesn't match any real user? It is
  still stored and displayed as plain text — no validation against the user list is performed in
  this phase, since no notification is triggered.
- What happens when an agent tries to insert a quick reply into a ticket that has no reply box
  visible yet (e.g., a closed ticket)? The insertion action should still be available; whether a
  reply can be sent on a closed ticket is governed by the existing ticket status rules, not by
  quick replies.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a dashboard screen showing only the tickets currently assigned
  to the signed-in agent.
- **FR-002**: System MUST show, on the dashboard, counts of the signed-in agent's assigned
  tickets broken down by status and separately by priority.
- **FR-003**: System MUST show a clear "no tickets assigned" state on the dashboard when the
  agent has none.
- **FR-004**: System MUST allow an agent to navigate from a dashboard ticket entry to that
  ticket's existing detail view.
- **FR-005**: System MUST display, within a ticket's detail view, a panel showing the linked
  customer's name and available contact details.
- **FR-006**: System MUST display, within that panel, the linked customer's most recent notes
  and their other tickets (if any), each with an independent empty state when none exist.
- **FR-007**: System MUST allow an agent to create a task with a title and due date.
- **FR-008**: System MUST allow a task to optionally reference a specific ticket and/or
  customer.
- **FR-009**: System MUST allow an agent to view their own tasks as a list and mark any task
  complete or incomplete.
- **FR-010**: System MUST show a clear "no tasks yet" state when an agent has none.
- **FR-011**: System MUST allow an agent to add an internal-only comment to a ticket, capturing
  the author and timestamp.
- **FR-012**: System MUST store and display "@name" text typed within an internal comment as
  plain text, without validating it against real users or sending any notification.
- **FR-013**: System MUST visually distinguish internal comments from the customer-facing ticket
  history established in Phase 2, and MUST show a clear empty state when a ticket has no internal
  comments yet.
- **FR-014**: System MUST allow an agent to create, view, and remove quick reply templates
  (title and body text).
- **FR-015**: System MUST allow an agent to insert a quick reply's text into a ticket's reply
  context with a single action.
- **FR-016**: System MUST show a clear "no quick replies yet" state when none exist.

### Key Entities

- **Task**: A personal follow-up item. Key attributes: title, due date, completion state, owning
  agent, optional reference to a Ticket, optional reference to a Customer, created/updated
  timestamps.
- **Ticket Comment** (internal): An agent-only note on a ticket, distinct from Phase 2's
  customer-facing `TicketEvent` history. Key attributes: comment text (may include plain-text
  "@name" mentions), author, timestamp, reference to the Ticket.
- **Quick Reply**: A reusable canned response template. Key attributes: title, body text, owning
  agent, created timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An agent can identify what to work on next from the dashboard alone, without
  visiting the full ticket list, in under 10 seconds of landing on it.
- **SC-002**: 100% of tickets shown on an agent's dashboard are assigned to that agent; 0% belong
  to other agents.
- **SC-003**: An agent can open a ticket's linked customer information (contact details, notes,
  other tickets) without leaving the ticket detail view, 100% of the time.
- **SC-004**: An agent can create a task and see it in their list in under 30 seconds.
- **SC-005**: An agent can add an internal comment and have a colleague see it (on ticket
  reload) within 2 seconds of it being saved.
- **SC-006**: An agent can insert a quick reply into a ticket reply box in a single action,
  saving them from retyping common responses.
- **SC-007**: All empty states (no tickets, no tasks, no internal comments, no quick replies)
  render correctly with no errors, verified across every section of the dashboard and ticket
  detail view.

## Assumptions

- Any authenticated agent may view any other agent's assigned-ticket counts on their own
  dashboard is out of scope — the dashboard only ever shows the signed-in agent's own tickets and
  tasks; broader team-visibility dashboards (e.g., a manager's view across all agents) are
  deferred to the Reports & Management phase.
- Quick replies are treated as personal to the creating agent in this phase (a simple owned
  list, consistent with this phase's POC-first scope); a shared/team-wide quick-reply library is
  not required, though nothing in the data model prevents adding that visibility later.
- @mentions are plain text only — no autocomplete against real users and no notification
  delivery. Real mention notifications depend on a notification engine, which the project plan
  explicitly places in a later phase (SLA & Automation).
- The customer info panel surfaces data that already exists from Phase 1 (Customer, Customer
  Notes) and Phase 2 (Tickets) — it introduces no new customer data of its own, only a
  read-only, ticket-detail-embedded view of it.
- Internal comments do not use the append-only `TicketEvent` mechanism from Phase 2; they are a
  distinct, separately-stored comment stream, since they represent free-form team discussion
  rather than a structured field-change log.
- Task due dates carry no automated reminder/notification behavior in this phase (no alerts,
  no emails) — they are a visual/list-sorting aid only; automated reminders are deferred to the
  SLA & Automation phase.
