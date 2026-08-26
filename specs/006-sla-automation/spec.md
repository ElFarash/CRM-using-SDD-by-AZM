# Feature Specification: Phase 5 — SLA & Automation

**Feature Branch**: `006-sla-automation`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 5: SLA & Automation"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - SLA Targets on Tickets (Priority: P1)

Every ticket automatically gets a response-time and resolution-time target based on its category
and priority, so agents and customers both know how quickly it should be handled, without anyone
having to set a deadline by hand.

**Why this priority**: This is the phase's foundational promise — "tickets get targets." Every
other capability in this phase (automatic assignment, escalation, notifications) exists to serve
or react to these targets, so nothing else is meaningful without them.

**Independent Test**: Can be fully tested by creating tickets with different category/priority
combinations and confirming each one shows the correct response-due and resolution-due times
based on the matching SLA policy, and that changing a ticket's priority recalculates its targets.

**Acceptance Scenarios**:

1. **Given** an SLA policy exists for a ticket's category and priority, **When** the ticket is
   created, **Then** its response-due and resolution-due times are calculated and shown on the
   ticket.
2. **Given** a ticket's priority is changed after creation, **When** the change is saved,
   **Then** its SLA due times are recalculated using the policy for the new priority.
3. **Given** no specific SLA policy matches a ticket's exact category/priority combination,
   **When** the ticket is created, **Then** a sensible default target still applies rather than
   leaving the ticket with no target at all.
4. **Given** an administrator is signed in, **When** they view the list of SLA policies,
   **Then** they see each policy's category, priority, response-time target, and resolution-time
   target.

---

### User Story 2 - Automatic Round-Robin Assignment (Priority: P2)

A newly created ticket that isn't manually assigned is automatically handed to the next
available agent in its department, cycling evenly through the department's agents, so no ticket
sits unassigned waiting for someone to notice it.

**Why this priority**: This directly serves the SLA targets from User Story 1 — a ticket with a
response deadline needs an owner working toward it — but the targets themselves are useful even
before auto-assignment exists, so this builds on, rather than blocks, User Story 1.

**Independent Test**: Can be fully tested by creating several tickets in sequence for the same
department and confirming they are assigned to that department's agents in rotating order, with
no agent receiving a second ticket before every other agent in the rotation has received one.

**Acceptance Scenarios**:

1. **Given** a new ticket is created without a manual assignee and a department can be
   determined for it, **When** the ticket is saved, **Then** it is automatically assigned to the
   next agent in that department's rotation.
2. **Given** several tickets are created in a row for the same department, **When** each is
   auto-assigned, **Then** assignments cycle evenly through that department's active agents
   before repeating.
3. **Given** a ticket is manually assigned at creation time, **When** it is saved, **Then**
   automatic assignment does not override the manual choice.
4. **Given** a department has no active agents to assign to, **When** a ticket for that
   department is created, **Then** it remains unassigned with a clear indication why, rather than
   failing to create the ticket.

---

### User Story 3 - In-App Notifications (Priority: P3)

An agent sees a notification in the CRM when they're assigned a ticket and when one of their
tickets breaches its SLA target, so they don't have to keep checking the dashboard to notice
either event.

**Why this priority**: Notifications make the targets and assignments from Stories 1–2
actionable in the moment, but the system already functions (just less conveniently) without
them — this is additive, not blocking.

**Independent Test**: Can be fully tested by getting a ticket assigned to an agent and confirming
a notification appears for them, then letting (or forcing, for test purposes) a ticket to breach
its SLA and confirming a separate notification appears.

**Acceptance Scenarios**:

1. **Given** a ticket is assigned to an agent (manually or automatically), **When** the
   assignment happens, **Then** that agent sees a new notification about it.
2. **Given** a ticket assigned to an agent breaches its response or resolution SLA target,
   **When** the breach is detected, **Then** that agent sees a new notification about it.
3. **Given** an agent has unread notifications, **When** they view their notification list,
   **Then** they can tell which are unread and mark them as read.
4. **Given** an agent has no notifications yet, **When** they open the notification list,
   **Then** they see a clear empty state rather than an error.

---

### User Story 4 - Scheduled Escalation for Overdue Tickets (Priority: P4)

A recurring background check finds tickets that have breached their SLA target and haven't been
resolved, and flags them as escalated so they stand out from normal tickets across the system.

**Why this priority**: Escalation depends on SLA targets existing (User Story 1) to know what
"overdue" means, and pairs naturally with notifications (User Story 3) to be useful, but the
flagging behavior itself is a distinct, independently verifiable mechanism — a scheduled check
that runs and acts, regardless of whether anyone is watching notifications at that moment.

**Independent Test**: Can be fully tested by creating a ticket with a breached SLA target (or
waiting for one to breach), triggering the scheduled check, and confirming the ticket is flagged
escalated and a corresponding history entry and notification are produced.

**Acceptance Scenarios**:

1. **Given** a ticket's SLA target has passed and the ticket is not yet Resolved or Closed,
   **When** the scheduled check runs, **Then** the ticket is flagged as escalated.
2. **Given** a ticket is escalated by the scheduled check, **When** an agent views its history,
   **Then** the escalation appears as a recorded event, consistent with other tracked ticket
   changes.
3. **Given** a ticket is escalated by the scheduled check, **When** the check completes,
   **Then** the ticket's current assignee (or, if unassigned, every active agent) receives a
   notification about the escalation.
4. **Given** a ticket is already escalated or already Resolved/Closed, **When** the scheduled
   check runs again, **Then** it does not re-flag or re-notify for the same breach.

---

### User Story 5 - Email Notification for SLA Breach and Assignment (Priority: P5)

In addition to the in-app notification, an agent also receives a real email when they're
assigned a ticket or one of their tickets breaches its SLA, so they're reachable even when
they're not actively looking at the CRM.

**Why this priority**: This is the smallest addition in this phase — it reuses the in-app
notification events from Story 3 and the real email delivery mechanism already built in
Communication Channels, adding a second delivery path rather than any new detection logic.

**Independent Test**: Can be fully tested by triggering an assignment or SLA breach and
confirming the agent's email address receives a real email describing the event, in addition to
the in-app notification already covered by User Story 3.

**Acceptance Scenarios**:

1. **Given** an agent is assigned a ticket, **When** the assignment happens, **Then** they
   receive an email describing the assignment, in addition to the in-app notification.
2. **Given** an agent's ticket breaches its SLA target, **When** the breach is detected,
   **Then** they receive an email describing the breach, in addition to the in-app notification.
3. **Given** the email fails to send, **When** the failure occurs, **Then** the in-app
   notification is still created and visible — email delivery failure must not silently suppress
   the underlying notification.

---

### Edge Cases

- What happens when a ticket's category or priority is changed to one with no exact matching SLA
  policy? The default target from User Story 1's Acceptance Scenario 3 applies.
- How does round-robin assignment behave when an agent is deactivated mid-rotation? They must be
  skipped in future rotations without breaking the cycle for the remaining active agents.
- What happens if the scheduled escalation check itself fails partway through (e.g., a database
  hiccup)? Already-processed tickets in that run must not be double-flagged or double-notified on
  the next successful run; unprocessed ones are simply picked up on the next scheduled run.
- What happens when a ticket's SLA is breached but it has no assignee at all (auto-assignment
  found no active agents, per User Story 2 Edge Cases)? Notifications for that breach must still
  reach every active agent rather than being silently dropped because there's no specific
  assignee.
- How does the system handle a ticket that is manually marked Resolved or Closed exactly as it
  breaches its SLA? Once a ticket reaches Resolved or Closed, it must no longer be eligible for
  escalation, even if its due time technically already passed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an administrator to define SLA policies specifying a
  response-time target and a resolution-time target per category/priority combination.
- **FR-002**: System MUST calculate and store a response-due time and a resolution-due time on a
  ticket when it is created, based on the matching SLA policy for its category and priority.
- **FR-003**: System MUST recalculate a ticket's SLA due times whenever its priority changes.
- **FR-004**: System MUST apply a default response/resolution target when no SLA policy exactly
  matches a ticket's category/priority combination, so every ticket always has a target.
- **FR-005**: System MUST allow an administrator to view the list of configured SLA policies with
  their targets.
- **FR-006**: System MUST automatically assign a newly created ticket to the next agent in a
  round-robin rotation of that ticket's department's active agents, when no agent was manually
  specified at creation.
- **FR-007**: System MUST NOT override a manually specified assignee with automatic assignment.
- **FR-008**: System MUST rotate automatic assignments evenly across a department's active
  agents, excluding deactivated agents from the rotation.
- **FR-009**: System MUST leave a ticket unassigned, with a clear indication why, when its
  department has no active agents available for automatic assignment.
- **FR-010**: System MUST create an in-app notification for an agent when a ticket is assigned to
  them (manually or automatically).
- **FR-011**: System MUST create an in-app notification for the responsible agent(s) when a
  ticket breaches its response or resolution SLA target.
- **FR-012**: System MUST allow an agent to view their notifications, distinguish read from
  unread, and mark notifications as read.
- **FR-013**: System MUST show a clear empty state when an agent has no notifications.
- **FR-014**: System MUST run a scheduled check that identifies tickets whose SLA target has
  passed and that are not Resolved or Closed, and flags each as escalated.
- **FR-015**: System MUST record an escalation performed by the scheduled check as a ticket
  history event, consistent with other tracked changes.
- **FR-016**: System MUST NOT re-flag or re-notify a ticket that is already escalated, or that
  has since reached Resolved or Closed, on subsequent scheduled check runs.
- **FR-017**: System MUST notify a ticket's current assignee when the scheduled check escalates
  it; if the ticket has no assignee, System MUST notify every active agent instead.
- **FR-018**: System MUST send a real email, in addition to the in-app notification, when an
  agent is assigned a ticket or one of their tickets breaches its SLA target.
- **FR-019**: System MUST still create the in-app notification even if the corresponding email
  fails to send — email delivery failure MUST NOT suppress the in-app notification.

### Key Entities

- **SLA Policy**: An admin-defined target. Key attributes: category reference, priority
  reference, response-time target (duration), resolution-time target (duration).
- **Ticket** (extended, not new): gains response-due and resolution-due timestamps, calculated
  from the matching SLA Policy at creation and recalculated on priority change.
- **Notification**: An in-app alert for an agent. Key attributes: recipient (agent), type (e.g.,
  assignment, SLA breach, escalation), message, reference to the related ticket, read/unread
  state, created timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of newly created tickets have a response-due and resolution-due time
  calculated and visible immediately after creation.
- **SC-002**: 100% of priority changes result in correctly recalculated SLA due times.
- **SC-003**: Across a run of new tickets for one department, automatic assignments are spread
  evenly across that department's active agents — no agent receives a second ticket before every
  other active agent has received one.
- **SC-004**: An agent sees an in-app notification for a new assignment within 1 minute of the
  assignment happening.
- **SC-005**: 100% of tickets that breach their SLA target and remain open are flagged escalated
  within one scheduled-check cycle.
- **SC-006**: No ticket is escalated or notified about more than once for the same breach,
  verified across repeated scheduled-check runs.
- **SC-007**: An agent assigned a ticket, or whose ticket breaches SLA, receives both an in-app
  notification and an email describing the event, verified for 100% of such events during
  testing (excluding cases where email delivery itself fails, per FR-019).

## Assumptions

- No role-based "supervisor" or "manager" concept exists yet (role-based access control remains
  deferred to the Security & Administration phase, consistent with earlier phases). Escalation
  therefore notifies the ticket's current assignee, or every active agent if unassigned, rather
  than routing to a specific supervisor role.
- The scheduled escalation check runs on a fixed interval (e.g., every few minutes) rather than
  being configurable through a UI in this phase — schedule configurability is not required by
  the plan's "simple table, no visual rule builder yet" framing.
- SLA policies are managed via a simple admin list (view + the ability to add), consistent with
  the plan's "simple table, no visual rule builder yet" — a full policy editor/rule builder is
  out of scope.
- Round-robin rotation state (whose turn is next) is tracked per department at the simplest level
  needed to rotate evenly; no weighting, skill-based routing, or workload-based balancing is
  required this phase, per the plan's explicit "no skill-based routing yet."
- Email notifications (User Story 5) reuse the real email-sending capability already built in the
  Communication Channels phase; no new email infrastructure is introduced.
- A ticket's "department" for round-robin purposes is whatever department is already recorded on
  it (optionally set at creation, per Ticket Management); tickets with no department set are not
  auto-assigned, since there is no rotation pool to draw from without one.
