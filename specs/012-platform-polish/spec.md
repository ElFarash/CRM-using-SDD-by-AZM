# Feature Specification: Platform Polish

**Feature Branch**: `012-platform-polish`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "phase 11 platform polish"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete Bilingual & RTL Coverage (Priority: P1)

An agent, administrator, or customer whose preferred language is Arabic uses every screen
in the system — not just the login page and navigation shell — fully in Arabic with a
correct right-to-left layout, with no leftover English text, mislabeled fields, or broken
layout mirroring anywhere in the product.

**Why this priority**: Arabic/English support and RTL layout were established as a
non-negotiable baseline from Phase 0, but only at the shell level — every feature phase
since then (tickets, customers, SLA, knowledge base, portal, reports, security admin,
integrations) shipped screens whose day-to-day content may still be English-only or whose
layout doesn't correctly mirror in RTL. This is the single largest usability gap for the
product's stated bilingual audience and touches every other user story in this phase, so it
is addressed first.

**Independent Test**: Can be fully tested by switching the language toggle to Arabic and
navigating through every screen in the product (agent, admin, and customer portal), and
confirming all visible text is translated and all layouts (forms, tables, navigation, modals,
charts) correctly mirror to right-to-left with no visual breakage.

**Acceptance Scenarios**:

1. **Given** a user sets their preferred language to Arabic, **When** they navigate to any
   screen in the agent, admin, or customer portal areas, **Then** all labels, buttons,
   messages, and system-generated text on that screen display in Arabic.
2. **Given** a user is viewing the system in Arabic, **When** a screen contains a form,
   table, or multi-column layout, **Then** the layout direction is mirrored (right-to-left)
   consistently, including icons and directional indicators that imply direction (e.g.
   "next"/"back" arrows).
3. **Given** a user is viewing the system in Arabic, **When** they trigger a validation
   error, confirmation dialog, or system notification, **Then** the message text appears in
   Arabic.
4. **Given** a user switches their language preference mid-session, **When** the change is
   applied, **Then** already-loaded screens update to the new language and layout direction
   without requiring a full application restart.

---

### User Story 2 - Mobile-Responsive Experience (Priority: P2)

An agent, administrator, or customer accessing the system from a phone or tablet can read
and operate every screen without horizontal scrolling, overlapping elements, or
unreachable controls, across the agent workspace, admin screens, and the customer portal.

**Why this priority**: Independently valuable and testable without depending on the i18n
work, but ranked second because a correctly-translated screen that is unusable on a small
viewport is still an incomplete experience for the same broad audience (agents checking
tickets on the go, customers submitting requests from a phone).

**Independent Test**: Can be fully tested by loading each major screen at common mobile and
tablet viewport widths and confirming all content and controls remain usable (readable text,
tappable controls, no clipped or overlapping elements, no required horizontal scroll for
primary content).

**Acceptance Scenarios**:

1. **Given** a user opens the customer portal on a phone-sized screen, **When** they submit a
   ticket or browse knowledge-base articles, **Then** the form and article content are fully
   readable and usable without zooming or horizontal scrolling.
2. **Given** an agent opens their ticket dashboard on a tablet-sized screen, **When** they
   view the ticket list and open a ticket's detail view, **Then** both remain fully readable
   and every action (reply, assign, change status) is reachable and tappable.
3. **Given** an administrator opens a data-heavy screen (e.g. a report or the audit log) on a
   narrow viewport, **When** the screen renders, **Then** tables/charts adapt (e.g. via
   horizontal scroll contained to the table itself, stacked layout, or column prioritization)
   rather than breaking the page layout.
4. **Given** a user rotates their device between portrait and landscape, **When** the
   orientation changes, **Then** the layout adapts without loss of state (e.g. form input,
   scroll position within reason).

---

### User Story 3 - Multi-Department & Multi-Branch Workflows (Priority: P3)

An administrator manages the organization's departments and branches directly in the
product (rather than via direct database edits), and any user working across a
multi-branch organization can filter and scope their views (tickets, customers, reports) to
a specific department or branch.

**Why this priority**: The underlying data model has supported department/branch
associations since Phase 0, and basic filtering already exists per earlier phases, so this
story is additive workflow/UI value rather than a foundational gap — real value, but
narrower in audience (organizations actually operating multiple departments/branches) than
the language and responsiveness work above.

**Independent Test**: Can be fully tested by having an administrator create a new department
and branch, assign users/customers/tickets to them through the UI, and confirm that
department/branch-scoped filters on ticket lists, customer lists, and reports correctly
narrow results to the selected scope.

**Acceptance Scenarios**:

1. **Given** an administrator is on the organization management screen, **When** they create
   a new department or branch with a name and code, **Then** it becomes available for
   assignment across the system (users, customers, tickets).
2. **Given** an administrator views the org management screen, **When** they view a
   department or branch, **Then** they see a summary of who and what is currently assigned
   to it (e.g. user count, open ticket count).
3. **Given** a user is viewing the ticket list, customer list, or a management report,
   **When** they apply a department or branch filter, **Then** only records belonging to
   that department/branch are shown.
4. **Given** an administrator attempts to deactivate a department or branch that still has
   active users or open tickets assigned to it, **When** they confirm the action, **Then**
   the system warns them of the current assignments before deactivating (existing
   assignments are preserved, not deleted).

---

### User Story 4 - Custom Branding (Priority: P4)

An administrator configures the organization's visual identity — logo, primary color theme,
and outbound email template appearance — so the product and its email communications
reflect the organization's brand rather than a generic default.

**Why this priority**: Purely cosmetic/identity value with no functional dependency on the
other three stories; valuable for a production rollout but the least critical to core
day-to-day usability, so it is built last within this phase.

**Independent Test**: Can be fully tested by having an administrator upload a logo, select a
theme color, and send a test outbound email, then confirming the logo and color appear
throughout the UI and the email reflects the configured branding.

**Acceptance Scenarios**:

1. **Given** an administrator is on the branding settings screen, **When** they upload a
   logo image and select a primary color, **Then** the logo and color are applied across the
   application shell (navigation, login screen, customer portal) without requiring a
   redeploy.
2. **Given** branding has been configured, **When** an outbound email (e.g. ticket reply,
   notification) is sent, **Then** the email includes the configured logo and reflects the
   configured color scheme in its template.
3. **Given** an administrator uploads a logo file that is not a supported image type or
   exceeds a reasonable size limit, **When** they attempt to save it, **Then** the system
   rejects it with a clear explanation rather than silently failing or corrupting the
   display.
4. **Given** no custom branding has been configured, **When** any user opens the
   application, **Then** they see the existing default branding with no visual regression.

---

### Edge Cases

- What happens when a translation is missing for a specific string in Arabic? The system
  MUST NOT display a blank or raw translation-key string — it falls back to the English
  string rather than breaking the layout, while the gap is treated as a defect to fix, not
  an acceptable end state.
- What happens when a very long translated string (Arabic strings are often longer than
  their English source) doesn't fit its original English-sized UI element? The layout MUST
  accommodate reasonable text-length variation (wrapping, truncation with full text
  available on hover/expand) rather than clipping critical information.
- What happens when a screen is viewed at a viewport width between "mobile" and "desktop"
  breakpoints? The layout MUST degrade gracefully at intermediate widths, not just at the
  specific breakpoints that were explicitly designed for.
- What happens when a ticket, customer, or user has no department/branch assigned (allowed
  since those fields are optional)? It MUST still appear in unfiltered views and MUST be
  excluded from any specific department/branch filter (not miscategorized into a default).
- What happens when an administrator removes a branch's custom branding after it was
  configured? The system MUST revert cleanly to default branding, not leave a broken
  half-applied state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a complete Arabic translation for all user-facing text
  across every screen delivered in Phases 0 through 10 (agent, admin, and customer-facing
  areas), not limited to navigation and shell-level text.
- **FR-002**: System MUST render every screen with a correctly mirrored right-to-left layout
  when the active language is Arabic, including directional icons and multi-column/table
  layouts.
- **FR-003**: System MUST apply a language/direction change to the current session
  immediately, without requiring the user to reload the application.
- **FR-004**: System MUST fall back to English for any string without an available Arabic
  translation, rather than showing a blank value or a raw translation key.
- **FR-005**: System MUST present every screen in the agent workspace, admin area, and
  customer portal in a usable, non-clipped, non-overlapping layout at common mobile and
  tablet viewport widths.
- **FR-006**: System MUST make every primary action on a screen (e.g. submit, reply, assign,
  change status, filter) reachable and operable via touch input at mobile/tablet widths.
- **FR-007**: System MUST adapt data-dense views (tables, charts, dashboards) to narrow
  viewports through a defined strategy (contained horizontal scroll, stacking, or column
  prioritization) rather than breaking the overall page layout.
- **FR-008**: System MUST provide an administrative screen to create, edit, and deactivate
  Departments and Branches without direct database access.
- **FR-009**: System MUST show, for each Department or Branch, a summary of currently
  assigned users and open tickets.
- **FR-010**: System MUST allow filtering of ticket lists, customer lists, and management
  reports by Department and/or Branch.
- **FR-011**: System MUST warn an administrator about existing active assignments (users,
  open tickets) before a Department or Branch is deactivated, and MUST preserve those
  existing assignments rather than clearing them on deactivation.
- **FR-012**: System MUST allow an administrator to upload/replace an organization logo and
  select a primary theme color, applied across the application shell and customer portal.
- **FR-013**: System MUST apply the configured logo and color scheme to outbound email
  templates.
- **FR-014**: System MUST validate uploaded logo files for supported type and a reasonable
  maximum size, rejecting invalid uploads with a clear, specific error message.
- **FR-015**: System MUST fall back to default branding with no visual defects when no
  custom branding has been configured or after custom branding is removed.
- **FR-016**: System MUST restrict Department/Branch management and branding configuration
  to users with the appropriate administrative permission, consistent with the system's
  existing role-based access control.

### Key Entities

- **Translation Coverage**: Not a data entity but a completeness property — every
  user-facing string introduced by any prior phase has both an English and an Arabic value
  registered in the system's translation source.
- **Department** *(existing entity, extended)*: Gains an administrative management surface
  and an assignment summary (user count, open ticket count) in this phase; the underlying
  record already exists since Phase 0.
- **Branch** *(existing entity, extended)*: Same extension as Department — administrative
  management surface and assignment summary added in this phase.
- **Branding Configuration**: The organization's visual identity settings — logo image
  reference, primary theme color, and whether custom branding is currently active (vs.
  default).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of screens across the agent, admin, and customer portal areas display
  fully in Arabic (no untranslated strings) when Arabic is the active language, verified
  across a full navigation pass of the product.
- **SC-002**: 100% of screens render with correct RTL mirroring in Arabic with zero layout
  defects (overlapping text, misaligned icons, broken tables) found during a full RTL QA
  pass.
- **SC-003**: Every primary screen in the agent, admin, and customer portal areas is fully
  usable (no horizontal scroll on primary content, all actions reachable) at common mobile
  and tablet viewport widths.
- **SC-004**: An administrator can create a new department or branch and have it usable
  (assignable, filterable) elsewhere in the system within the same session, in under 2
  minutes, with no direct database access.
- **SC-005**: Filtering any of the ticket list, customer list, or management reports by
  department/branch returns only in-scope records with no cross-scope leakage, verified
  across at least 3 distinct department/branch combinations.
- **SC-006**: An administrator can configure custom branding (logo + color) and see it
  reflected across the application shell and in a subsequently sent outbound email within
  the same session.
- **SC-007**: Removing or never configuring custom branding results in zero visual defects
  in the default branding state.

## Assumptions

- "Every screen built so far" (per the project's phased plan) means all screens delivered in
  Phases 0 through 10 (this being Phase 11); Phase 10's Integrations admin screens
  (delivered immediately prior to this phase) are included in the i18n/RTL/responsive scope.
  AI features (Phase 12) do not yet exist and are out of scope by definition.
- "Common mobile and tablet viewport widths" follows standard industry breakpoints (roughly
  phone: ~375–428px, tablet: ~768–1024px, desktop: 1024px+) — no specific device list is
  mandated beyond that reasonable range, consistent with standard responsive web practice
  referenced in the project's default assumptions.
- Custom branding in this phase is organization-wide (one logo/color/email theme for the
  whole CRM instance), not per-branch/per-department branding — the feature description says
  "custom branding" without specifying multi-tenant granularity, and per-branch branding
  would be a significantly larger scope than a single POC-level branding pass; this can be
  extended to per-branch granularity in a later phase if needed.
- Department/Branch management in this phase covers the administrative CRUD/assignment-view
  workflow and cross-screen filtering described in PLAN.md's Phase 11 scope ("org management
  UI, branch-scoped views/filters/reports"); it does not introduce new organizational
  concepts (e.g. a formal org-chart hierarchy or approval workflows) beyond what Department
  and Branch already represent.
- Branding assets (logos) are stored using the same file-storage mechanism already
  established for other file uploads in the system (e.g. customer attachments), not a new
  storage integration.
- This phase does not change any underlying data model beyond what's needed for the
  Branding Configuration entity and Department/Branch assignment summaries — Department and
  Branch schemas themselves are unchanged (already first-class since Phase 0).
