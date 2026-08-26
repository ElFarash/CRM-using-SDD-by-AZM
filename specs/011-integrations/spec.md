# Feature Specification: Integrations

**Feature Branch**: `011-integrations`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "phase 10 integrations"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Public API Access for External Systems (Priority: P1)

An external system (e.g. a partner application, an internal tool, or a scripted
integration) authenticates with an API key issued by an administrator and uses it to create
tickets, look up tickets, and create/look up customers, without needing a staff member's
login credentials.

**Why this priority**: This is the foundational capability the whole phase exists for —
every other integration in this phase (ERP sync, outbound webhooks) either consumes or
complements this same external-facing surface. Without it, "the CRM talks to the outside
world" has no entry point at all.

**Independent Test**: Can be fully tested by having an administrator issue an API key,
then using only that key (no user login) to create a ticket via the API, retrieve it, and
confirm it appears identically to a ticket created through the normal agent UI — including
being visible in existing ticket lists, reports, and audit logging.

**Acceptance Scenarios**:

1. **Given** an administrator is on the API key management screen, **When** they generate a
   new API key for an external system, **Then** the key is shown once in full and the system
   stores only a way to verify it later (not the reusable plaintext).
2. **Given** a valid API key, **When** an external system calls the public API to create a
   ticket with customer, category, and description, **Then** the ticket is created and
   appears in the standard ticket list exactly as if an agent had created it.
3. **Given** an invalid, revoked, or missing API key, **When** a request is made to any
   public API endpoint, **Then** the request is rejected with a clear authentication error
   and no data is created or returned.
4. **Given** an administrator revokes an API key, **When** a subsequent request uses that
   key, **Then** the request is rejected immediately, with no grace period.
5. **Given** a valid API key, **When** an external system requests a list of tickets or
   customers, **Then** only the fields intended for external consumption are returned (no
   internal-only fields such as other API keys or full audit history).

---

### User Story 2 - Inbound ERP Customer Sync (Priority: P2)

An administrator triggers a one-way sync that pulls customer/company records from an
external ERP-like source into the CRM, so customer data entered in the company's system of
record doesn't have to be manually re-entered by agents.

**Why this priority**: This delivers real, visible value (fewer manual data-entry errors,
one source of truth for company records) but depends on User Story 1 only loosely — it uses
its own dedicated sync mechanism, not the public API — so it can be built and demonstrated
independently once the integration surface exists.

**Independent Test**: Can be fully tested by pointing the sync at a source containing a
handful of customer/company records, triggering a sync run, and confirming matching
customer records appear or update in the CRM with a visible indication of when they were
last synced and from where.

**Acceptance Scenarios**:

1. **Given** an administrator configures and triggers a sync run, **When** the source
   contains customer records not yet present in the CRM, **Then** new customer records are
   created and tagged as ERP-sourced.
2. **Given** a customer record was previously created by a sync, **When** the source record
   changes and a sync runs again, **Then** the existing CRM customer record is updated
   rather than duplicated.
3. **Given** a sync run encounters a record it cannot process (e.g. missing required field),
   **When** the run completes, **Then** that record is skipped and reported, while all other
   valid records in the same run still sync successfully.
4. **Given** an administrator opens the sync history, **When** they view a past run,
   **Then** they see when it ran, how many records were created/updated/skipped, and any
   error details for skipped records.

---

### User Story 3 - Outbound Event Webhooks (Priority: P3)

An administrator registers one or more external URLs to receive notifications when key
ticket events happen (created, closed, escalated), so external systems can react to CRM
activity without polling the CRM's API.

**Why this priority**: Valuable and independently testable, but the least foundational of
the three — the CRM is fully functional for external consumers via the public API (P1) and
customer data is unified via ERP sync (P2) even before any webhook exists. This is the
"push" complement to the "pull" capability already delivered.

**Independent Test**: Can be fully tested by registering a webhook pointing at a
test endpoint, performing an action that fires a registered event (e.g. closing a ticket),
and confirming the test endpoint receives a correctly-shaped notification shortly after the
action, with a visible delivery record in the CRM showing success or failure.

**Acceptance Scenarios**:

1. **Given** an administrator registers a webhook URL and selects the "ticket closed"
   event, **When** a ticket is subsequently closed, **Then** the registered URL receives a
   notification containing the ticket's identifying details and the event type.
2. **Given** a registered webhook URL is unreachable or returns an error, **When** an event
   fires, **Then** the CRM records the delivery attempt as failed and retries a limited
   number of times before giving up, without blocking or failing the original ticket action.
3. **Given** an administrator views the webhook delivery log, **When** they inspect a past
   delivery, **Then** they can see the event type, target URL, timestamp, outcome
   (success/failure), and response status if one was received.
4. **Given** an administrator deletes or disables a webhook registration, **When** an event
   that would have matched it fires afterward, **Then** no delivery attempt is made to that
   URL.

---

### Edge Cases

- What happens when an API key is used at a very high request rate? The system MUST apply a
  reasonable rate limit per key and reject excess requests with a clear "too many requests"
  response rather than degrading for everyone.
- What happens when the ERP source is unreachable when a sync is triggered? The run MUST
  fail cleanly, be recorded as failed with a reason, and leave existing customer data
  untouched (no partial overwrite from a broken connection).
- What happens when an ERP-sourced customer record is later edited manually by an agent, and
  a new sync run pulls an update for the same record? The edit conflict MUST be handled
  predictably (see Assumptions — sync overwrites, since ERP is the system of record for the
  fields it owns) rather than silently discarding one side unpredictably.
- What happens when a webhook target is registered for an event type, but that event fires
  before the CRM can determine the delivery succeeded (e.g. mid-retry)? The originating
  ticket action MUST already be complete and visible to users; webhook delivery is best-effort
  and never blocks or reverses the underlying action.
- What happens when an administrator deletes an API key that is actively being used? Existing
  in-flight requests may complete, but no new request with that key is accepted afterward.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an administrator to generate a named API key for an
  external system, shown in full only once at creation time.
- **FR-002**: System MUST allow an administrator to view the list of issued API keys (name,
  creation date, last-used date, active/revoked status) without exposing the reusable
  plaintext key again after creation.
- **FR-003**: System MUST allow an administrator to revoke an API key, taking effect
  immediately for all subsequent requests.
- **FR-004**: System MUST authenticate every public API request using a valid, active API
  key, rejecting requests with a missing, invalid, or revoked key.
- **FR-005**: System MUST expose public API operations for external systems to: create a
  ticket, retrieve a ticket by identifier, list tickets, create a customer, retrieve a
  customer by identifier, and list customers.
- **FR-006**: System MUST apply a per-key rate limit to public API requests and reject
  requests over the limit with a distinct, clear response.
- **FR-007**: System MUST record which API key performed each public API action, so external
  activity is traceable back to the issuing key (consistent with the CRM's existing
  actor-traceability expectations for internal actions).
- **FR-008**: System MUST allow an administrator to configure and manually trigger an ERP
  customer sync run against a configured source.
- **FR-009**: System MUST create a new CRM customer record for each source record not
  already linked to an existing CRM customer, and MUST update the existing linked CRM
  customer record for source records that were previously synced.
- **FR-010**: System MUST tag customer records that originated from or are linked to the ERP
  sync, distinguishing them from customers created directly in the CRM.
- **FR-011**: System MUST record a history of sync runs, each with a timestamp, counts of
  records created/updated/skipped, and error details for any skipped record.
- **FR-012**: System MUST NOT modify any existing CRM customer data if a sync run fails
  before completing (no partial writes from a failed run beyond records already
  successfully processed before the failure).
- **FR-013**: System MUST allow an administrator to register an outbound webhook consisting
  of a target URL and one or more selected event types (ticket created, ticket closed,
  ticket escalated).
- **FR-014**: System MUST send a notification to every active, matching webhook registration
  when a selected event occurs, containing enough information to identify the ticket and
  the event type.
- **FR-015**: System MUST retry a failed webhook delivery a limited number of times with
  increasing delay, then mark it as permanently failed without blocking or reversing the
  originating action.
- **FR-016**: System MUST record a delivery log for every webhook attempt, including target
  URL, event type, timestamp, outcome, and response status when available.
- **FR-017**: System MUST allow an administrator to disable or delete a webhook
  registration, after which no further deliveries are attempted for it.
- **FR-018**: System MUST restrict API key management, ERP sync configuration/triggering,
  and webhook registration to users with the appropriate administrative permission,
  consistent with the CRM's existing role-based access control.
- **FR-019**: System MUST log API-key management, ERP sync runs, and webhook registration
  changes in the CRM's existing audit trail.

### Key Entities

- **API Key**: A credential issued to one external system. Has a name/label, a way to verify
  a presented key without storing it in reusable plaintext, creation timestamp, last-used
  timestamp, and active/revoked status. Not tied to a specific human user's login session.
- **ERP Sync Run**: A single execution of the customer sync process. Has a start/end
  timestamp, outcome status, and counts of records created, updated, and skipped, plus
  per-record error details for anything skipped.
- **ERP-Linked Customer Reference**: The association between a CRM customer record and its
  originating external source record, including an external identifier and last-synced
  timestamp, used to detect "already synced" vs. "new" records on subsequent runs.
- **Webhook Registration**: A target URL plus the set of event types it subscribes to,
  active/inactive state, and creation metadata.
- **Webhook Delivery Attempt**: A single notification attempt for one event against one
  webhook registration. Has the event type, timestamp, outcome, response status (if any),
  and retry count.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An external system can create and retrieve a ticket using only an
  administrator-issued API key, with zero staff-user credentials involved, in under 5
  minutes of integration effort for a developer following the API documentation.
- **SC-002**: 100% of public API requests without a valid, active API key are rejected with
  no data created or exposed.
- **SC-003**: An administrator can trigger an ERP sync run and see its outcome (records
  created/updated/skipped) within the same session, without needing to check logs outside
  the CRM.
- **SC-004**: Re-running a sync against an unchanged source produces zero duplicate customer
  records across at least 3 consecutive runs.
- **SC-005**: A registered webhook target receives a notification for a matching event
  within a short, predictable delay of the event occurring, and 100% of delivery attempts
  (success or failure) are visible in the delivery log.
- **SC-006**: A temporarily unreachable webhook target does not cause the originating ticket
  action (create/close/escalate) to fail, error, or roll back for the end user.

## Assumptions

- API keys authenticate external *systems*, not individual external human users — one key
  per integration/system, not per person; this matches the "external systems to create/read
  tickets and customers" framing in the project's phased plan.
- The public API surface for this phase covers tickets and customers only (create/read/list),
  matching the plan's explicit scope; it does not yet expose knowledge-base, reports, or
  administrative operations to external systems.
- The ERP source for this phase is a stand-in/mock endpoint the CRM pulls from on demand
  (manually triggered, not a continuous real-time sync) — the plan explicitly defers which
  real ERP system will eventually be connected, so this phase builds the sync mechanism and
  a mock/example source, not a specific vendor's connector.
- Sync conflict resolution: when both an ERP source record and a manual CRM edit have
  changed the same field, the sync run overwrites with the ERP value, since the ERP is
  treated as the system of record for company/customer profile data being synced. Agents can
  still edit ERP-linked customers between syncs; a later sync run will overwrite those
  fields again on the next pull.
- Hardening the Email/SMS/WhatsApp channel adapters from stubs (Phase 4) into real provider
  connections, while named in this phase's plan, is out of scope for this spec because it
  depends entirely on which providers are contracted/chosen — a decision not yet made — and
  is not a new user-facing capability but a provider swap behind the existing shared channel
  adapter interface. It is deferred to a follow-up spec once a provider is selected.
- Rate limiting is a simple fixed per-key request-count limit over a rolling window,
  consistent with this project's POC-first approach — no tiered/burst/paid-plan complexity.
- Webhook retry uses a small, fixed number of attempts (industry-standard: a handful of
  retries with increasing delay) rather than unlimited retries, to avoid unbounded background
  load from a permanently dead target.
- API key management, ERP sync, and webhook registration are internal/admin-facing screens
  (agents/admins working inside the CRM), not part of the separate customer portal.
