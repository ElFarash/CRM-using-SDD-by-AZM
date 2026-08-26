# Feature Specification: Phase 2 — Ticket Management

**Feature Branch**: `003-ticket-management`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 2: Ticket Management"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and View Tickets (Priority: P1)

An agent opens an existing customer's record (or starts fresh) and creates a support ticket
describing the customer's issue — with a title, description, category, and priority — then
finds that ticket again later in a list of all tickets and opens it to see its full detail.

**Why this priority**: This is the core ticketing loop. Without the ability to create and see
tickets, no other capability in this phase (assignment, status workflow, history) has anything
to operate on, and every later phase (Agent Dashboard, Communication Channels) that reads or
writes tickets depends on this existing first.

**Independent Test**: Can be fully tested by creating a new ticket for an existing customer,
confirming it appears in the ticket list with status "Open", and opening its detail view to
confirm all entered fields display correctly — delivers a working ticket record on its own.

**Acceptance Scenarios**:

1. **Given** an agent is signed in and a customer record exists, **When** they submit a new
   ticket with a title, description, category, priority, and the linked customer, **Then** the
   ticket is created with status "Open" and appears in the ticket list.
2. **Given** an agent omits the title, category, or priority, **When** they attempt to submit
   the ticket, **Then** the system rejects the submission and explains what is missing.
3. **Given** at least one ticket exists, **When** an agent views the ticket list, **Then** they
   see each ticket's title, linked customer, status, and priority at a glance.
4. **Given** an agent selects a ticket from the list, **When** the detail view opens, **Then**
   they see the ticket's full description, category, priority, status, linked customer, and (if
   set) assigned agent.

---

### User Story 2 - Assign a Ticket to an Agent (Priority: P2)

An agent (e.g., a team lead) assigns an unassigned ticket to a specific agent by picking that
agent from a list of users, so it's clear who owns working the ticket. A ticket can later be
reassigned to a different agent.

**Why this priority**: Assignment is central to a working support queue, but a ticket is still
fully readable and manageable without it — it depends on tickets already existing (User Story 1)
and is independently valuable on top of that.

**Independent Test**: Can be fully tested by opening an unassigned ticket, assigning it to an
agent from a dropdown of users, and confirming the ticket now shows that agent as the assignee;
then reassigning it to a different agent and confirming the change.

**Acceptance Scenarios**:

1. **Given** an unassigned ticket, **When** an agent selects a user from the list of available
   agents and confirms, **Then** the ticket shows that user as the assigned agent.
2. **Given** a ticket already assigned to one agent, **When** it is reassigned to a different
   agent, **Then** the ticket shows only the new agent as the current assignee.
3. **Given** an agent views the ticket list, **When** tickets have assignees, **Then** the
   assigned agent's name is visible without opening each ticket individually.

---

### User Story 3 - Manage Ticket Status Workflow (Priority: P3)

An agent moves a ticket through its lifecycle — Open → In Progress → Resolved → Closed — as work
progresses, and can flag a ticket as escalated at any point to call attention to it, independent
of its current status.

**Why this priority**: The status workflow is what makes a ticket actionable over time, but the
ticket is still useful as a static record without it — this builds on tickets already existing
(User Story 1) and is independently testable.

**Independent Test**: Can be fully tested by moving a single ticket through each status in
sequence and confirming the current status updates each time, then toggling the escalation flag
and confirming it is visibly indicated, independent of status.

**Acceptance Scenarios**:

1. **Given** a ticket with status "Open", **When** an agent moves it to "In Progress", **Then**
   the ticket's status updates and is reflected immediately wherever the ticket is shown.
2. **Given** a ticket with status "Resolved" or "Closed", **When** an agent reopens it, **Then**
   its status moves back to "In Progress".
3. **Given** any ticket regardless of status, **When** an agent toggles its escalation flag on,
   **Then** the ticket is visibly marked as escalated in both the list and detail views, and the
   flag can be toggled off again.

---

### User Story 4 - View Ticket History (Priority: P4)

An agent opens a ticket's history timeline to see every status change, assignment change, and
other tracked field change that has happened to it, in order, with who made each change and
when.

**Why this priority**: History provides accountability and context, but it is a read-only view
of activity already captured by the other stories — it is the smallest addition on top of an
already-functional ticketing loop.

**Independent Test**: Can be fully tested by performing a sequence of changes on a ticket
(status change, assignment) and confirming each appears as a distinct, correctly-ordered,
correctly-attributed entry in that ticket's history timeline.

**Acceptance Scenarios**:

1. **Given** a newly created ticket, **When** an agent opens its history timeline, **Then** they
   see a "ticket created" entry recording who created it and when.
2. **Given** a ticket that has had its status changed and been assigned, **When** an agent opens
   its history timeline, **Then** they see one entry per change, each showing what changed, the
   acting agent, and the timestamp, ordered chronologically.
3. **Given** a ticket's history timeline, **When** any agent views it later, **Then** none of the
   entries can be edited or removed — the history is append-only.

---

### User Story 5 - Manage Ticket Categories and Priorities (Priority: P5)

An administrator maintains the list of ticket categories (e.g., "Billing", "Technical") and
priorities (e.g., "Low", "High") available when creating or editing a ticket, adding new ones as
the business needs change.

**Why this priority**: A working set of default categories and priorities is required for User
Story 1 to function at all, but the ability to *manage* that list administratively is the
smallest, most deferrable piece of this phase — it mirrors how Department/Branch data existed
before their admin UI existed in an earlier phase.

**Independent Test**: Can be fully tested by adding a new category (or priority), confirming it
immediately becomes selectable when creating a ticket, and confirming an attempt to remove a
category or priority still used by an existing ticket is prevented.

**Acceptance Scenarios**:

1. **Given** an administrator is signed in, **When** they add a new ticket category or priority,
   **Then** it appears in the list and is immediately selectable on the ticket creation form.
2. **Given** a category or priority is currently used by at least one existing ticket, **When**
   an administrator attempts to remove it, **Then** the system prevents the removal and explains
   why.
3. **Given** a category or priority is not used by any ticket, **When** an administrator removes
   it, **Then** it no longer appears as a selectable option.

---

### Edge Cases

- What happens when an agent tries to create a ticket without picking an existing customer? The
  system must reject the submission and explain that a customer must be selected.
- How does the system handle an attempt to assign a ticket to a user who no longer has an active
  account? The system must prevent the assignment and explain why.
- What happens when an agent attempts a status change that skips the defined sequence (e.g.,
  "Open" directly to "Closed")? The system must reject transitions that aren't part of the
  supported forward flow or the explicit reopen-to-"In Progress" path, and explain why.
- How does the ticket list behave when no tickets exist yet? It must show a clear "no tickets
  yet" state rather than an error or unexplained blank screen.
- What happens if two agents change the same ticket's status at nearly the same time? The system
  must apply the changes without corrupting the record (last write wins is acceptable for this
  phase), and both changes must still appear correctly in the ticket's history.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an agent to create a ticket capturing at minimum: title,
  description, category, priority, and a linked existing customer.
- **FR-002**: System MUST reject ticket creation when title, category, priority, or the linked
  customer is missing, with a clear explanation of what's missing.
- **FR-003**: System MUST set a newly created ticket's status to "Open" automatically.
- **FR-004**: System MUST allow an agent to optionally associate a ticket with a Department
  and/or a Branch.
- **FR-005**: System MUST allow an agent to view a list of all tickets showing, at minimum,
  title, linked customer, status, priority, and assigned agent (if any).
- **FR-006**: System MUST show a clear "no tickets yet" state when no tickets exist.
- **FR-007**: System MUST allow an agent to view the full detail of a single ticket, including
  all captured fields and the linked customer.
- **FR-008**: System MUST allow an agent to assign a ticket to a user from the list of active
  agent accounts.
- **FR-009**: System MUST reject assignment to a user whose account is inactive, with a clear
  explanation.
- **FR-010**: System MUST allow a ticket to be reassigned, replacing the previous assignee with
  the new one.
- **FR-011**: System MUST support ticket status values Open, In Progress, Resolved, and Closed,
  and MUST only allow the forward sequence Open → In Progress → Resolved → Closed, plus an
  explicit reopen transition from Resolved or Closed back to In Progress.
- **FR-012**: System MUST reject any status transition that is not part of the supported
  sequence, with a clear explanation.
- **FR-013**: System MUST allow an agent to toggle an escalation flag on a ticket independently
  of its status, and MUST visibly indicate escalated tickets in both list and detail views.
- **FR-014**: System MUST record a history entry whenever a ticket is created, its status
  changes, or its assignment changes, capturing what changed, the acting agent, and the time.
- **FR-015**: System MUST allow an agent to view a ticket's history as a chronologically ordered
  timeline.
- **FR-016**: System MUST NOT allow any ticket history entry to be edited or deleted once created
  (append-only).
- **FR-017**: System MUST provide a default set of ticket categories and priorities available
  immediately, before any administrator has managed them.
- **FR-018**: System MUST allow an administrator to add new ticket categories and priorities,
  which become immediately selectable on the ticket creation/edit forms.
- **FR-019**: System MUST prevent removal of a category or priority that is currently used by at
  least one existing ticket, with a clear explanation.

### Key Entities

- **Ticket**: A customer support issue being tracked. Key attributes: title, description,
  category, priority, status (Open/In Progress/Resolved/Closed), escalation flag, linked
  customer, assigned agent (optional), optional Department reference, optional Branch reference,
  created/updated timestamps.
- **Ticket Category**: An admin-managed classification for tickets (e.g., "Billing"). Key
  attributes: name, unique identifier/code.
- **Ticket Priority**: An admin-managed urgency level for tickets (e.g., "High"). Key
  attributes: name, unique identifier/code, relative ordering (so priorities can be compared/
  sorted).
- **Ticket Event**: An append-only history entry describing a change to a ticket (creation,
  status change, assignment change). Key attributes: event type, description of the change,
  acting agent, timestamp, reference to the ticket.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An agent can create a new ticket for an existing customer in under 1 minute.
- **SC-002**: An agent can find a specific ticket and open its full detail in under 15 seconds
  from the ticket list.
- **SC-003**: 100% of status changes are reflected correctly in both the ticket list and detail
  view immediately after the change.
- **SC-004**: 100% of attempted invalid status transitions are rejected with an explanation,
  verified across all non-sequential transition attempts.
- **SC-005**: Every tracked change to a ticket (creation, status change, assignment) appears in
  that ticket's history timeline, verified for 100% of changes made during testing.
- **SC-006**: An administrator can add a new category or priority and have it usable on a new
  ticket within 1 minute, with no separate deployment or configuration step required.
- **SC-007**: Attempts to delete an in-use category or priority are blocked 100% of the time.

## Assumptions

- A default set of ticket categories (e.g., General, Billing, Technical) and priorities (e.g.,
  Low, Medium, High, Urgent) is seeded so ticket creation works from the start, consistent with
  how Department/Branch data was seeded ahead of its own admin UI in an earlier phase.
- Any authenticated agent may create, view, assign, and change the status of any ticket in this
  phase — no per-department/per-branch visibility restriction or role-based permission is
  enforced yet; fine-grained access control remains out of scope until the Security &
  Administration phase, consistent with earlier phases.
- Ticket deletion is out of scope for this phase — only create, list, view, status transitions,
  assignment, and history are required, matching this phase's stated goal of making "the core
  ticketing loop work end-to-end."
- The "list of active agent accounts" available for assignment is every currently-active user in
  the system; no distinction between "agent" and other roles exists yet, since role-based
  permissions are deferred (see above).
- Concurrent edits to the same ticket are resolved last-write-wins; no conflict-resolution UI is
  required in this phase, and both changes are still individually captured in the ticket's
  history.
- Priorities carry a simple relative ordering (e.g., Low < Medium < High < Urgent) to support
  sorting/comparison, but no numeric SLA behavior is attached to that ordering in this phase —
  SLA timers and automation are explicitly deferred to the SLA & Automation phase.
