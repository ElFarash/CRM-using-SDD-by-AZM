# Phase 0 Research: Platform Polish

No `NEEDS CLARIFICATION` markers remain in the Technical Context. The items below resolve
design questions raised by spec.md and by the current state of the codebase (confirmed via
direct code inspection, not assumption — see each decision's rationale).

## Decision: i18n/RTL infrastructure is already correct — this story is a content/QA pass, not new plumbing

**Rationale**: Direct inspection of `frontend/src/app/i18n.ts` and `index.html` confirms
`react-i18next` is fully configured and a language-change listener already calls
`document.documentElement.setAttribute('dir', ...)`, so RTL mirroring activates automatically
via CSS logical properties/Tailwind's RTL-aware utilities the moment `dir="rtl"` is set —
there is no missing infrastructure. The translation files already carry 599 leaf keys across
18 namespaces (`app`, `login`, `common`, `landing`, `org`, `admin`, `language`, `customers`,
`tickets`, `dashboard`, `tasks`, `publicForm`, `quickReplies`, `slaPolicies`,
`knowledgeBase`, `notifications`, `portal`, `reports`), and three sampled feature files
across three different phases (`TicketDetailPage.tsx`, `AuditLogPage.tsx`,
`TicketVolumeReportPage.tsx`) showed consistent `useTranslation()`/`t()` usage with no
hardcoded strings found. This means Phase 11's i18n work is a *systematic audit-and-fix*
across the full screen inventory (finding the exceptions the sample didn't catch, plus
RTL-specific layout bugs like hardcoded `ml-`/`mr-`/`left-`/`right-` Tailwind classes that
don't flip in RTL) rather than building translation/direction-switching machinery from
scratch.

**Alternatives considered**: None — this is a factual finding from code inspection, not a
design choice with alternatives.

## Decision: Use Tailwind's logical-property-aware utilities and existing breakpoints; no new responsive framework

**Rationale**: `tailwind.config.ts` uses Tailwind's default `sm`/`md`/`lg`/`xl` breakpoints
(no custom breakpoint set), and several pages already use `md:grid-cols-2`/`lg:grid-cols-3`
patterns — establishing a "default single-column, expand at `md`/`lg`" convention this phase
continues rather than replaces. The RTL audit (above) and the responsive audit are combined
into the same pass where they overlap (e.g. replacing `ml-4` with the logical `ms-4` fixes
both a responsive *and* an RTL correctness issue in one edit), rather than being sequenced as
fully separate passes.

**Alternatives considered**:
- A dedicated CSS-in-JS or component library for responsive layout — rejected, Tailwind's
  existing utility classes are sufficient and consistent with Constitution I's fixed stack.
- Custom breakpoints tuned to specific device widths — rejected, Tailwind's defaults already
  cover the "common mobile and tablet viewport widths" range spec.md's Assumptions describe;
  introducing custom breakpoints this late would create two competing conventions across old
  and new code for no proven benefit.

## Decision: Department/Branch assignment summaries are computed at read time, not stored/denormalized

**Rationale**: FR-009 requires showing "a summary of currently assigned users and open
tickets" per Department/Branch. Since `users.department_id`/`branch_id` and
`tickets.department_id`/`branch_id` already exist as FKs (Phase 0), the summary is a simple
`COUNT(...) GROUP BY department_id` aggregate query added to `org_service.list_departments`/
`list_branches`, computed fresh on each request. At this project's POC scale (low tens of
departments/branches, low thousands of tickets), a live aggregate is simpler and always
correct — no cache-invalidation problem to solve.

**Alternatives considered**:
- A denormalized counter column updated on every ticket/user create — rejected as premature
  optimization (Constitution II) for data volumes where a live `COUNT` is effectively
  instant.

## Decision: `department_id`/`branch_id` filters added directly to existing list service functions and query params, not a new generic filtering framework

**Rationale**: The Explore report confirms `GET /api/tickets`, `/api/customers`, and all four
`/api/reports/*` endpoints currently accept no department/branch filter at all — this is
genuinely new backend work (FR-010), not a UI-only gap. The simplest correct addition is one
new optional query param each (`department_id: uuid.UUID | None`,
`branch_id: uuid.UUID | None`), applied as an additional `WHERE` clause alongside each
endpoint's existing filters, exactly matching the pattern already used for `status`/
`category_id`/`priority_id` on tickets and `q` on customers — no new abstraction layer.

**Alternatives considered**:
- A generic, reusable "scoped query" mixin/base class across all list services — rejected,
  three-to-four call sites sharing one extra optional filter each doesn't justify an
  abstraction layer per Constitution II; a straightforward, repeated `if department_id:
  query = query.where(...)` at each site is easier to read and modify independently.

## Decision: Branding is a single-row `branding_configuration` table, not a per-branch/per-tenant table

**Rationale**: spec.md's Assumptions are explicit that branding in this phase is
organization-wide. A table with exactly one row (enforced at the application layer — the
service always reads/creates the single row by a well-known lookup, e.g. "the most recently
updated row" or a fixed sentinel ID) is simpler than a proper singleton-pattern DB constraint
for a POC, and leaves room to add a `branch_id` FK later without a breaking schema change if
per-branch branding is ever requested (a nullable `branch_id` column could be added in a
future migration; not built now since it's not requested).

**Alternatives considered**:
- Store branding config as rows in a generic key-value settings table — rejected, a proper
  typed table (`logo_path`, `primary_color_hex`, timestamps) is clearer and type-safe for the
  two concrete fields this phase actually needs, consistent with this codebase's existing
  preference for typed tables over generic KV stores (e.g. `SlaPolicy`, not a generic
  `Setting` table).
- A `branch_id`-scoped table from the start — rejected per spec.md's explicit
  organization-wide scope Assumption; would be speculative complexity for an unrequested
  requirement (Constitution II).

## Decision: Branding is exposed via a public (unauthenticated) `GET /api/branding` endpoint; updates are `config:manage`-gated

**Rationale**: FR-012 requires the logo/color to appear "across the application shell
(navigation, login screen, customer portal)" — the login screen and public customer-facing
support form (`routers/public.py`, unauthenticated by design since Phase 4) render *before*
any authentication, so the branding data must be fetchable without a token. It contains no
sensitive information (a logo image reference and a hex color), so exposing it publicly
carries no security risk, unlike every other admin-facing read in this system. Configuration
changes remain gated behind the existing `config:manage` permission (Phase 9), extending that
permission's already-established scope over "system configuration" screens rather than
minting a new permission — consistent with Phase 9's own precedent of one coarse
`config:view`/`config:manage` pair covering categories, priorities, SLA policies, canned
replies, departments, and branches; branding is simply one more item in that same class.

**Alternatives considered**:
- Require auth for `GET /api/branding` and have the login screen use a fallback/default
  logo until authenticated — rejected, directly contradicts FR-012's requirement that
  branding apply to the login screen itself, and the customer portal's public support form
  needs it before any login exists at all.
- A new `branding:manage` permission — rejected, unnecessary permission proliferation for a
  single settings screen when the existing `config:manage` already covers exactly this class
  of "system configuration" admin action (research.md's Phase 9 precedent).

## Decision: Logo storage reuses `attachment_storage.py`'s existing local-filesystem mechanism, under a new `branding/` subdirectory

**Rationale**: `attachment_storage.py` already implements UUID-keyed file storage with
type/size validation (PDF/PNG/JPEG/DOCX/XLSX/TXT, 10MB max) under the `attachments_data`
Docker volume — reusing this mechanism (restricting the accepted types to image formats:
PNG/JPEG/SVG for a logo, with a smaller size cap appropriate to a logo, e.g. 2MB) avoids
introducing a second storage abstraction or a new volume for a single-file, low-volume use
case (FR-014). A `branding/` subdirectory keeps logo files namespaced separately from
per-customer attachments for operational clarity.

**Alternatives considered**:
- A dedicated cloud/S3-compatible object storage integration for branding assets — rejected,
  disproportionate infrastructure for one logo file at POC scale, and would introduce a
  storage mechanism inconsistent with every other file upload in the system (Constitution I's
  fixed-stack spirit — don't introduce a second storage pattern without a proven need).

## Decision: Frontend theming via a small set of CSS custom properties, not a full Tailwind design-token reskin

**Rationale**: The Explore report confirms Tailwind's theme is currently unconfigured
(`extend: {}`) and colors are hardcoded utility classes (`bg-blue-600`, etc.) throughout
every existing feature. Retrofitting every hardcoded color class across the entire frontend
into a themeable token system is a large, high-risk refactor with no functional requirement
asking for it — spec.md's FR-012 only requires the logo/color to apply "across the
application shell" (nav, login, portal), not every button on every screen. This phase
introduces a small number of CSS custom properties (e.g. `--brand-primary`,
`--brand-primary-contrast`) set once at app load by a new `ThemeProvider` (reads
`GET /api/branding`, sets `document.documentElement.style.setProperty(...)`), and a
deliberately small set of "brand surface" components (top nav bar, primary CTA buttons, the
login screen's accent, the portal header) are switched from hardcoded Tailwind color
utilities to reference the CSS variables (via Tailwind's arbitrary-value syntax,
`bg-[var(--brand-primary)]`, which requires no Tailwind config change). Every other existing
screen keeps its current hardcoded colors unchanged — an explicit, bounded scope decision,
not an oversight.

**Alternatives considered**:
- Extend `tailwind.config.ts`'s theme with CSS-variable-backed color tokens and repaint every
  screen — rejected as disproportionate to FR-012's actual scope (application *shell*, not
  every screen) and a much larger, riskier change than this phase's "polish" framing
  justifies (Constitution II).
- A JS-only theming solution (inline styles computed in React, no CSS variables) — rejected,
  CSS custom properties are simpler, don't require passing theme props through every
  component tree, and are the standard low-overhead approach for "small number of themeable
  values, everything else static."

## Decision: Outbound branded email uses a multipart/alternative MIME message with an inline (CID-referenced) logo image, plain-text part always included

**Rationale**: `email_service.py` currently sends plain-text-only email via the stdlib
`email` package. FR-013 requires branding to apply to outbound email templates. The
minimal-diff approach is to build a `multipart/alternative` message (plain text kept as the
existing fallback part, a new HTML part added when branding is configured) with the logo
attached as a `multipart/related` inline image referenced by `Content-ID` in the HTML —
avoiding a dependency on externally-hosted image URLs (which could break if the CRM instance
isn't publicly reachable) and avoiding introducing a templating engine (Jinja2, etc.) for what
is a small, fixed HTML shell with a logo and one accent color substituted in.

**Alternatives considered**:
- A full HTML templating engine (Jinja2) — rejected as disproportionate for one fixed email
  shell with two substituted values (logo, color); Python f-strings/`.format()` building a
  small, fixed HTML skeleton is sufficient and avoids a new dependency (Constitution I).
- Reference the logo via a hosted URL instead of inline CID — rejected, requires the CRM's
  attachment-serving endpoint to be reachable from the recipient's mail client (which may not
  hold for a local/POC deployment), whereas an inline CID image is self-contained in the
  email itself.
