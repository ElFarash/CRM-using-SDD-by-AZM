# Feature Specification: Security & Administration

**Feature Branch**: `010-security-administration`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "Phase 9 — Security & Administration"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Role-Based Access Control (Priority: P1)

An administrator defines roles with specific permission sets (e.g., Agent, Supervisor,
Admin) and assigns them to users, so that each user can only see and do what their role
allows. When a user without the right permission attempts a restricted action (via UI or
direct API call), the system blocks it.

**Why this priority**: This is the foundational capability the whole phase exists for.
Every prior phase currently relies on a single loose role string with no real enforcement;
without proper RBAC, sensitive actions (deleting tickets, managing users, viewing all
customers) are effectively unprotected. Nothing else in this phase is meaningful without it.

**Independent Test**: Can be fully tested by creating a role with a limited permission set,
assigning it to a test user, and confirming that user is blocked (with a clear error, not a
crash) from actions outside that permission set both in the UI (action hidden/disabled) and
via a direct API call (403 response).

**Acceptance Scenarios**:

1. **Given** an administrator is on the role management screen, **When** they create a new
   role and select a subset of available permissions, **Then** the role is saved and appears
   in the list of assignable roles.
2. **Given** a user has been assigned a role without "delete ticket" permission, **When** the
   user attempts to delete a ticket (via UI or direct API call), **Then** the action is
   denied and the user sees a clear "not authorized" message.
3. **Given** an administrator edits an existing role to remove a permission, **When** a user
   with that role is currently logged in, **Then** the user loses access to the corresponding
   action on their next request without needing to be manually deactivated.
4. **Given** an administrator attempts to remove the last permission that allows role
   management from all Admin-capable roles, **When** they attempt to save, **Then** the
   system prevents the change so the system is never left with no user able to manage roles.

---

### User Story 2 - Audit Log (Priority: P2)

An administrator or supervisor reviews a chronological, filterable log of who changed what
and when across tickets, customers, users, and knowledge-base articles, so that any
disputed or suspicious change can be traced back to a specific actor and moment.

**Why this priority**: Traceability is the direct complement to access control — RBAC
prevents unauthorized actions going forward, while the audit log answers "what actually
happened" after the fact, including by authorized users. It depends on RBAC existing first
(to know who is allowed to view it) but is independently valuable and testable on its own.

**Independent Test**: Can be fully tested by performing a create/update/delete action on a
ticket, customer, user, or KB article, then confirming an audit entry appears with the
correct actor, entity, timestamp, and a description of what changed, and that the log can
be filtered by entity type, actor, and date range.

**Acceptance Scenarios**:

1. **Given** an agent updates a ticket's status, **When** the change is saved, **Then** an
   audit log entry is created recording the actor, the entity (ticket + ID), the timestamp,
   and the before/after values of the changed field.
2. **Given** an administrator opens the audit log screen, **When** they filter by entity
   type "User" and a date range, **Then** only matching audit entries are displayed.
3. **Given** a user record is deleted, **When** an administrator views the audit log,
   **Then** the deletion is recorded and remains visible even though the user record itself
   no longer exists.
4. **Given** a non-admin, non-supervisor user attempts to open the audit log screen,
   **When** the page loads, **Then** access is denied.

---

### User Story 3 - System Configuration Screens (Priority: P3)

An administrator manages categories, priorities, SLA policies, canned replies, and
departments/branches through dedicated admin UI screens, instead of relying on seed data or
direct database edits as in earlier phases.

**Why this priority**: This is an operational convenience and safety improvement (removing
the need for direct DB access, which is itself a security risk) rather than a new
capability — the underlying data already exists from earlier phases. It is valuable and
independently testable, but the system is still secure and auditable without it if RBAC and
audit logging (P1/P2) are in place.

**Independent Test**: Can be fully tested by having an administrator add, edit, and
deactivate a category, priority, SLA policy, canned reply, and department/branch entirely
through the UI, then confirming the change is reflected wherever that data is used (e.g., a
new category appears in the ticket creation form) without any direct database access.

**Acceptance Scenarios**:

1. **Given** an administrator is on the category management screen, **When** they add a new
   category, **Then** it immediately becomes available for selection when creating or
   editing a ticket.
2. **Given** an administrator deactivates a priority level that is currently in use by open
   tickets, **When** they attempt to save, **Then** existing tickets keep their assigned
   priority but the deactivated priority is no longer selectable for new or edited tickets.
3. **Given** an administrator edits an SLA policy's response-time target, **When** they save
   the change, **Then** new tickets created after the change use the updated target while
   already-open tickets keep the target that was active when they were created.
4. **Given** an administrator without department-management permission opens the
   departments/branches screen, **When** the page loads, **Then** they see the list in
   read-only form and cannot edit or create entries.

---

### Edge Cases

- What happens when an administrator tries to assign a role to themselves that would remove
  their own ability to manage roles? The system MUST prevent an administrator from
  self-demoting out of the last role capable of managing RBAC (mirrors Acceptance Scenario
  1.4, applied to self-assignment).
- How does the system handle an audit log entry for an action performed by a user who is
  later deleted? The actor reference MUST remain human-readable (e.g., retain the actor's
  name/identifier as a snapshot) even after the user record is removed.
- What happens when two administrators edit the same role's permissions at the same time?
  The system MUST apply a last-write-wins save and not silently merge or corrupt the
  permission set.
- What happens when a permission check is required but the permission system itself is
  unreachable (e.g., misconfiguration)? The system MUST fail closed (deny the action) rather
  than fail open (allow it).
- How does the system handle configuration changes (e.g., deactivating a category) that are
  referenced by historical/closed records? Historical records MUST retain their original
  reference and display correctly even after the referenced item is deactivated.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support defining roles as distinct records, each composed of a
  named set of permissions, rather than a fixed string value on the user.
- **FR-002**: System MUST allow an administrator to create, edit, and deactivate roles and
  to assign one or more roles to a user.
- **FR-003**: System MUST enforce permission checks on every protected API route, denying
  access with a clear, non-crashing response when the acting user's role(s) lack the
  required permission.
- **FR-004**: System MUST hide or disable UI actions and navigation the current user is not
  permitted to perform, in addition to enforcing the restriction on the backend.
- **FR-005**: System MUST prevent any change that would leave the system with no role
  capable of managing roles and permissions.
- **FR-006**: System MUST record an audit log entry for every create, update, and delete
  operation on tickets, customers, users, and knowledge-base articles, capturing the acting
  user, the entity and record affected, a timestamp, and the specific field-level change(s).
- **FR-007**: System MUST retain audit log entries even after the record they describe is
  deleted, and MUST retain a readable reference to the acting user even after that user is
  deleted.
- **FR-008**: System MUST provide a screen, restricted to users with audit-viewing
  permission, to browse and filter the audit log by entity type, acting user, and date
  range.
- **FR-009**: System MUST provide admin UI screens to create, edit, and deactivate
  categories, priorities, SLA policies, canned replies, and departments/branches, replacing
  the need for direct database edits.
- **FR-010**: System MUST prevent deactivated configuration items (categories, priorities,
  SLA policies, canned replies, departments, branches) from being selectable on new or edited
  records, while preserving their display on existing records that already reference them.
- **FR-011**: System MUST restrict access to each system configuration screen based on the
  acting user's permissions, showing a read-only view (or no access) to users without the
  corresponding management permission.
- **FR-012**: System MUST re-evaluate a user's permissions on each request rather than
  caching them for the lifetime of a login session, so role/permission changes take effect
  without requiring the affected user to log out and back in.
- **FR-013**: System MUST deny access by default when a permission check cannot be evaluated
  (fail closed), rather than allowing the action to proceed.

### Key Entities

- **Role**: A named, administrator-managed set of permissions (e.g., Agent, Supervisor,
  Admin). Has a name, description, active/inactive state, and an associated list of
  permissions. Assignable to one or more users.
- **Permission**: A discrete, system-defined capability (e.g., "delete ticket", "manage
  users", "view audit log") that can be included in a role's permission set. Permissions are
  defined by the system, not created ad hoc by administrators.
- **Audit Log Entry**: An immutable record of a single mutation, capturing the acting user
  (with a durable name/identifier snapshot), the affected entity type and record, the
  timestamp, the operation type (create/update/delete), and the specific field-level
  before/after values where applicable.
- **System Configuration Item**: A general category covering Ticket Category, Priority, SLA
  Policy, Canned Reply, Department, and Branch — each already modeled in earlier phases, now
  additionally exposed through dedicated admin management screens with an active/inactive
  state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of protected API routes deny access to users lacking the required
  permission, verified with no exceptions across ticket, customer, user, and knowledge-base
  operations.
- **SC-002**: Every create, update, and delete action on a ticket, customer, user, or
  knowledge-base article produces a corresponding, correctly attributed audit log entry,
  with zero missed mutations across a full regression pass of those entities.
- **SC-003**: An administrator can perform an end-to-end role change (create role, assign
  permissions, assign to a user) in under 3 minutes without needing any direct database
  access.
- **SC-004**: An administrator can locate the audit trail for a specific disputed change
  (who changed a given record and when) in under 1 minute using the audit log filters.
- **SC-005**: All configuration previously requiring direct database edits (categories,
  priorities, SLA policies, canned replies, departments/branches) is manageable entirely
  through admin UI screens, with zero remaining POC-era seed-data-only settings.
- **SC-006**: A permission change made to a role takes effect for an already-logged-in
  affected user within the time of their next request, with no logout/login required.

## Assumptions

- Permission checks apply to the existing entities and actions introduced in Phases 0–8
  (users, departments, branches, customers, tickets, categories, priorities, SLA policies,
  canned replies, knowledge-base articles); channel adapters, reports, and future-phase
  entities (integrations, portal-specific data) are covered by the same RBAC mechanism when
  their own phases introduce them, not retrofitted here beyond what already exists.
- Only users with a role that includes role-management permission (expected to be the Admin
  role) can create/edit roles or assign roles to other users; this is enforced the same way
  as any other permission rather than being a separate hardcoded superuser concept.
- Audit log entries are retained indefinitely for this phase (no automatic purge/retention
  policy); a data-retention policy, if needed, is a separate future concern.
- The customer-facing portal (Phase 7) is out of scope for this phase's RBAC and audit
  logging — this phase covers internal agent/admin-facing access control, consistent with
  "Security & Administration" governing the internal system per PLAN.md.
- System configuration screens reuse the existing data already modeled for categories,
  priorities, SLA policies, canned replies, departments, and branches; this phase adds
  management UI and active/inactive state to that existing data rather than redesigning the
  underlying models.
- "Deactivating" a configuration item is a soft state change (hidden from new selection,
  preserved on historical records), not a hard delete, to avoid breaking existing references.
