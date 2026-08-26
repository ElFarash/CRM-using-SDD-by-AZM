# Feature Specification: Phase 1 — Customer Management

**Feature Branch**: `002-customer-management`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 1: Customer Management"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and View Customers (Priority: P1)

An agent signed in to the CRM creates a new customer record with the customer's basic profile
information, then finds and views that customer again later from a list of all customers.

**Why this priority**: Without a way to create and see customer records, no other capability in
this phase (or any later phase that references customers — tickets, communication channels,
etc.) has anything to operate on. This is the foundation of the entire phase.

**Independent Test**: Can be fully tested by creating a new customer record, confirming it
appears in the customer list, searching for it, and opening its detail view — delivers a working
customer database on its own.

**Acceptance Scenarios**:

1. **Given** an agent is signed in, **When** they submit a new customer's name and at least one
   contact detail (phone or email), **Then** the customer record is created and appears in the
   customer list.
2. **Given** a customer record already exists with a given email address, **When** an agent
   attempts to create another customer with that same email, **Then** the system rejects the
   duplicate with a clear message and does not create a second record.
3. **Given** at least one customer exists, **When** an agent searches the customer list by name,
   email, phone, or company, **Then** matching customers are shown.
4. **Given** an agent is viewing the customer list, **When** they select a specific customer,
   **Then** they see that customer's full profile details.

---

### User Story 2 - Edit Customer Details (Priority: P2)

An agent updates an existing customer's profile information (e.g., a changed phone number or
company name) to keep the record accurate.

**Why this priority**: Customer information changes over time; without editing, records go
stale and agents lose trust in the data, but the system is still usable for its core purpose
(create/find/view) without this.

**Independent Test**: Can be fully tested by opening an existing customer, changing one or more
fields, saving, and confirming the updated values persist and display correctly afterward.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a customer's detail view, **When** they update one or more
   profile fields and save, **Then** the customer record reflects the new values immediately and
   on subsequent visits.
2. **Given** an agent attempts to change a customer's email to one already used by a different
   customer, **When** they save, **Then** the system rejects the change with a clear message and
   keeps the original email.

---

### User Story 3 - Record Notes on a Customer (Priority: P3)

An agent adds a free-text note to a customer's record (e.g., a preference or reminder) so that
any agent working with this customer later has that context.

**Why this priority**: Notes add valuable shared context but are not required for the basic
create/find/view/edit loop to function.

**Independent Test**: Can be fully tested by opening a customer, adding a note, and confirming
it appears attributed to the author with a timestamp, in the customer's note history.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a customer's detail view, **When** they submit a new note,
   **Then** the note appears in that customer's note history with the author's name and the time
   it was added.
2. **Given** a customer has multiple notes, **When** an agent views the customer, **Then** notes
   are shown in chronological order (most recent first).
3. **Given** a customer has no notes yet, **When** an agent views the customer, **Then** the
   system clearly indicates there are no notes yet rather than showing an error or blank area.

---

### User Story 4 - Attach Files to a Customer (Priority: P4)

An agent uploads a supporting file (e.g., a signed contract or ID document) to a customer's
record so it is available to anyone working with that customer later.

**Why this priority**: File attachments are a useful supporting capability but depend on the
customer record already existing and are not required for the core management loop.

**Independent Test**: Can be fully tested by opening a customer, uploading a file, and
confirming it appears in that customer's attachment list and can be retrieved again.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a customer's detail view, **When** they upload a file, **Then**
   the file appears in that customer's attachment list along with who uploaded it and when.
2. **Given** a customer has one or more attachments, **When** an agent selects an attachment,
   **Then** they can retrieve/download the original file.
3. **Given** a customer has no attachments yet, **When** an agent views the customer, **Then**
   the system clearly indicates there are no attachments yet rather than an error or blank area.

---

### User Story 5 - View Customer Interaction History (Priority: P5)

An agent reviews a chronological log of recorded interactions with a customer (manually entered
in this phase, to be automatically populated once tickets and communication channels exist in
later phases) to understand the customer's history with the organization.

**Why this priority**: This is the smallest, most forward-looking piece of this phase — it
establishes the log structure that later phases will populate automatically, but has the least
standalone value today since entries must be added manually.

**Independent Test**: Can be fully tested by manually adding an interaction log entry to a
customer and confirming it appears in that customer's interaction history in chronological
order.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a customer's detail view, **When** they add a manual interaction
   log entry, **Then** it appears in the customer's interaction history with a timestamp and the
   recording agent's name.
2. **Given** a customer has interaction history entries, **When** an agent views the customer,
   **Then** entries are shown in chronological order.
3. **Given** an interaction history entry has been recorded, **When** any agent views it later,
   **Then** it cannot be edited or removed — the history is append-only.

---

### Edge Cases

- What happens when an agent tries to create a customer with no name and no contact details at
  all? The system must reject the submission and explain what is missing.
- How does the system handle a customer search that matches no records? It must show a clear
  "no results" state rather than an error or an unexplained empty screen.
- What happens when an agent uploads a file that is empty, unreadable, or exceeds the allowed
  size? The system must reject it with a clear explanation rather than silently failing.
- How does the system behave when a customer record has none of: notes, attachments, or
  interaction history? Each section must show its own empty state independently.
- What happens if two agents edit the same customer's profile at nearly the same time? The
  system must apply the saves without corrupting the record (last save wins is acceptable for
  this phase; no merge conflict UI is required).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an agent to create a new customer record capturing at minimum:
  name, and at least one of phone or email; company name is optional.
- **FR-002**: System MUST reject creation of a customer whose email matches an existing
  customer's email, with a clear explanation.
- **FR-003**: System MUST allow an agent to optionally associate a customer with a Department
  and/or a Branch at creation or later editing.
- **FR-004**: System MUST allow an agent to view a list of all customer records.
- **FR-005**: System MUST allow an agent to search/filter the customer list by name, email,
  phone, or company.
- **FR-006**: System MUST show a clear "no results" state when a search matches no customers.
- **FR-007**: System MUST allow an agent to view the full profile details of a single customer.
- **FR-008**: System MUST allow an agent to edit an existing customer's profile fields.
- **FR-009**: System MUST reject an edit that would change a customer's email to one already
  used by a different customer, with a clear explanation, and leave the original value intact.
- **FR-010**: System MUST allow an agent to add a free-text note to a customer record, recording
  the authoring agent and the time it was added.
- **FR-011**: System MUST display a customer's notes in chronological order (most recent first)
  and show a clear empty state when none exist.
- **FR-012**: System MUST allow an agent to upload a file attachment to a customer record,
  recording the uploading agent and the time it was added.
- **FR-013**: System MUST reject file uploads that are empty or exceed the system's maximum
  allowed file size, with a clear explanation.
- **FR-014**: System MUST allow an agent to retrieve/download a previously uploaded attachment
  from a customer record.
- **FR-015**: System MUST display a customer's attachments and show a clear empty state when
  none exist.
- **FR-016**: System MUST allow an agent to manually add an interaction history entry to a
  customer record, recording the authoring agent and the time it was added.
- **FR-017**: System MUST display a customer's interaction history in chronological order and
  show a clear empty state when none exist.
- **FR-018**: System MUST NOT allow any interaction history entry to be edited or deleted once
  created (append-only).

### Key Entities

- **Customer**: A person or organization the business supports. Key attributes: name, phone,
  email (unique), company name (optional), optional Department reference, optional Branch
  reference, created/updated timestamps.
- **Customer Note**: A free-text note attached to a customer. Key attributes: note text,
  authoring agent, timestamp, reference to the customer.
- **Customer Attachment**: A file attached to a customer. Key attributes: file name, uploading
  agent, timestamp, reference to the customer, reference/location of the stored file.
- **Customer Interaction**: An append-only log entry describing an interaction with a customer.
  Key attributes: description, authoring agent, timestamp, reference to the customer. In this
  phase entries are added manually; later phases (Ticket Management, Communication Channels)
  populate this log automatically.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An agent can create a new customer record in under 1 minute.
- **SC-002**: An agent can find a specific existing customer via search in under 10 seconds.
- **SC-003**: 100% of customer detail views render correctly — including notes, attachments,
  and interaction history sections — whether those sections are empty or populated.
- **SC-004**: A note added to a customer is visible in that customer's record within 2 seconds
  of submission.
- **SC-005**: A file attached to a customer can be successfully retrieved/downloaded in a later
  visit, 100% of the time for files within the allowed size/type.
- **SC-006**: Duplicate customer creation attempts (same email) are prevented 100% of the time,
  with a message that lets the agent understand why.
- **SC-007**: Editing an existing customer's profile is reflected correctly on the very next
  view of that customer, 100% of the time.

## Assumptions

- Department and/or Branch association on a Customer is optional in this phase (an agent may
  leave it unset); this is consistent with Phase 0's treatment of Department/Branch as
  referenceable-but-not-mandatory scoping attributes.
- File attachments are stored by the system itself (no specific external storage provider is
  assumed at the specification level); a reasonable maximum file size and a common set of file
  types (e.g., documents, images, PDFs) are enforced to prevent abuse, with exact limits left to
  the implementation.
- Customer deletion/archival is out of scope for this phase — only create, list, search, view,
  and edit are required, matching the phase's plan of "Agents can create and view customers."
  Removing a customer entirely (e.g., for data-retention/right-to-erasure requests) is deferred
  to a later phase.
- Interaction history entries are added manually by agents in this phase; automatic population
  from tickets or communication channels is explicitly deferred to those later phases.
- Concurrent edits to the same customer are resolved last-write-wins; no conflict-resolution UI
  is required in this phase.
- Any authenticated agent may create, view, edit, and annotate any customer in this phase — no
  per-department/per-branch visibility restriction is enforced yet; fine-grained access control
  remains out of scope until the Security & Administration phase, consistent with Phase 0.
