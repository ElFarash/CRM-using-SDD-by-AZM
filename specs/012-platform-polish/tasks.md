---

description: "Task list for Platform Polish"
---

# Tasks: Platform Polish

**Input**: Design documents from `/specs/012-platform-polish/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md — no dedicated test-writing tasks are
generated; `quickstart.md` validation (manual QA for Stories 1–2, API-level checks for
Stories 3–4) is included as a Polish-phase task.

**Organization**: Tasks are grouped by user story (US1 = Bilingual & RTL Coverage, US2 =
Mobile-Responsive, US3 = Multi-Department/Branch Workflows, US4 = Custom Branding). Per
plan.md, US1/US2 are *sweep* stories touching nearly every existing frontend file — grouped
into per-feature-area audit-and-fix tasks rather than one task per file, since a single
"fix i18n everywhere" task would not be independently actionable. US3/US4 are *bounded
addition* stories with concrete new files.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- File paths are relative to the repository root

---

## Phase 1: Setup

**Purpose**: Migration/model scaffolding for the new branding entity, and a shared i18n
tooling script the sweep stories rely on.

- [X] T001 Create Alembic migration `backend/alembic/versions/0011_platform_polish.py` chained after `0010_integrations` that creates `branding_configuration` per data-model.md (single-row table: `id`, `logo_path`, `primary_color_hex`, `updated_by_user_id`, `updated_at`)
- [X] T002 [P] Create `BrandingConfiguration` SQLAlchemy model in `backend/src/models/branding_configuration.py`
- [X] T003 [P] Write a leaf-key-parity check script at `frontend/scripts/check-i18n-parity.mjs` (or `.js`) that flattens `frontend/src/locales/en/translation.json` and `ar/translation.json` to dotted leaf-key paths and exits non-zero listing any key present in one file but not the other — used throughout US1's tasks and in Polish

**Checkpoint**: Migration and parity-check tooling ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Branding read/write plumbing every branding-consuming surface (login screen,
portal, email) depends on; org assignment-summary/filtering plumbing US3's screens depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Create `backend/src/schemas/branding.py`: `BrandingOut`, `BrandingUpdate` per contracts/branding-api.md
- [X] T005 Implement `backend/src/services/branding_service.py`: `get_active(session) -> BrandingConfiguration` (returns the seeded singleton row), `update(session, logo_file, primary_color_hex, remove_logo, remove_color, actor) -> BrandingConfiguration` (validates logo type/size reusing `attachment_storage.py`'s pattern, stores under a new `branding/` subdirectory, audit-logs via `audit_service.log(session, actor, "branding_configuration", config.id, "update", changes)`) (depends on T002, T004)
- [X] T006 Seed a default `BrandingConfiguration` row (fixed sentinel ID, `logo_path=None`, `primary_color_hex=None`) in `backend/src/seed.py`, called from the existing startup seed flow (depends on T002)
- [X] T007 [P] Add `assigned_user_count`/`open_ticket_count` computation and the pre-deactivation `warning` payload to `backend/src/services/org_service.py`'s department/branch list and update functions, per data-model.md
- [X] T008 [P] Add `department_id`/`branch_id` optional filter params to `backend/src/services/ticket_service.py`'s `list_tickets`
- [X] T009 [P] Add `department_id`/`branch_id` optional filter params to `backend/src/services/customer_service.py`'s `list_customers`
- [X] T010 [P] Add `department_id`/`branch_id` optional filter params to all four report functions in `backend/src/services/reports_service.py`

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Complete Bilingual & RTL Coverage (Priority: P1) 🎯 MVP

**Goal**: Every screen across agent, admin, and customer portal areas is fully translated in
Arabic with correct RTL mirroring, with automatic fallback to English for any gap.

**Independent Test**: Switch to Arabic, navigate every screen, confirm no English leakage and
correct RTL layout; run the leaf-key-parity script with zero mismatches.

### Implementation for User Story 1

Each task below audits its feature area for (a) any string not passed through `t()`, adding
missing keys to both `frontend/src/locales/en/translation.json` and `ar/translation.json`,
and (b) RTL-unsafe layout patterns (hardcoded `ml-`/`mr-`/`left-`/`right-`/`text-left`/
`text-right` Tailwind classes that don't mirror), replacing them with logical-property
equivalents (`ms-`/`me-`/`start-`/`end-`) per research.md.

- [X] T011 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/auth/` and the app shell (`frontend/src/app/router.tsx`, `LandingPage.tsx`)
- [X] T012 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/tickets/`
- [X] T013 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/customers/`
- [X] T014 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/dashboard/` and `frontend/src/features/tasks/`
- [X] T015 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/quick-replies/` and `frontend/src/features/sla-policies/`
- [X] T016 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/knowledge-base/`
- [X] T017 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/org/`
- [X] T018 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/reports/` (all 4 report pages + consolidated dashboard)
- [X] T019 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/admin/` (roles, audit log, API keys, ERP sync, webhooks) and `frontend/src/features/tickets/TicketLookupAdminPage.tsx`
- [X] T020 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/portal/` (customer-facing sign-up/sign-in/tickets/KB)
- [X] T021 [P] [US1] Audit & fix i18n/RTL in `frontend/src/features/public/` and `frontend/src/features/notifications/`
- [X] T022 [US1] Run `frontend/scripts/check-i18n-parity.mjs` and resolve any remaining key mismatches surfaced across T011–T021 (depends on T003, T011-T021)

**Checkpoint**: User Story 1 is fully functional and independently testable per quickstart.md Scenario 1.

---

## Phase 4: User Story 2 - Mobile-Responsive Experience (Priority: P2)

**Goal**: Every screen in the agent, admin, and customer portal areas is usable at common
mobile/tablet viewport widths, with data-dense views adapting rather than breaking layout.

**Independent Test**: Load each major screen at ~375px and ~768px widths, confirm no
horizontal scroll on primary content, all actions reachable, tables/charts adapt cleanly.

### Implementation for User Story 2

Each task below adds/fixes Tailwind responsive utility classes (`sm:`/`md:`/`lg:`, per
research.md's existing "single-column, expand at md/lg" convention) so the feature area's
forms, lists, and detail views remain usable at mobile/tablet widths, and wraps any wide
table/chart in a contained horizontal-scroll or stacked-layout container per FR-007.

- [X] T023 [P] [US2] Responsive pass on `frontend/src/features/tickets/` (list + detail + reply/comment forms)
- [X] T024 [P] [US2] Responsive pass on `frontend/src/features/customers/` (list + detail + notes/attachments)
- [X] T025 [P] [US2] Responsive pass on `frontend/src/features/dashboard/` and `frontend/src/features/tasks/`
- [X] T026 [P] [US2] Responsive pass on `frontend/src/features/reports/` (contained horizontal scroll for report tables/charts per FR-007)
- [X] T027 [P] [US2] Responsive pass on `frontend/src/features/admin/` (contained horizontal scroll for the audit log table and API key/webhook/ERP-run tables per FR-007)
- [X] T028 [P] [US2] Responsive pass on `frontend/src/features/knowledge-base/`, `frontend/src/features/quick-replies/`, `frontend/src/features/sla-policies/`, `frontend/src/features/org/`
- [X] T029 [P] [US2] Responsive pass on `frontend/src/features/portal/` (customer-facing ticket submission form and KB browsing — primary mobile-usage surface per spec.md User Story 2 Acceptance Scenario 1)
- [X] T030 [P] [US2] Responsive pass on `frontend/src/features/public/`, `frontend/src/features/auth/`, and the app shell nav (`frontend/src/app/router.tsx`, `LandingPage.tsx`) — confirm nav collapses to a usable pattern at mobile widths

**Checkpoint**: User Stories 1 and 2 both work independently per quickstart.md Scenario 2.

---

## Phase 5: User Story 3 - Multi-Department & Multi-Branch Workflows (Priority: P3)

**Goal**: Admins manage departments/branches with visible assignment summaries and a
deactivation warning; tickets, customers, and reports can be filtered by department/branch.

**Independent Test**: Create a department, assign a ticket to it, filter the ticket list by
it, deactivate it and confirm the warning + preserved assignment, per quickstart.md
Scenario 3.

### Implementation for User Story 3

- [X] T031 [US3] Extend `GET/PATCH /api/org/departments` and `/branches` in `backend/src/routers/org.py` to surface `assigned_user_count`/`open_ticket_count`/`warning` per contracts/org-filtering-api.md (depends on T007)
- [X] T032 [P] [US3] Add `department_id`/`branch_id` query params to `GET /api/tickets` in `backend/src/routers/tickets.py` (depends on T008)
- [X] T033 [P] [US3] Add `department_id`/`branch_id` query params to `GET /api/customers` in `backend/src/routers/customers.py` (depends on T009)
- [X] T034 [P] [US3] Add `department_id`/`branch_id` query params to all four report endpoints in `backend/src/routers/reports.py` (depends on T010)
- [X] T035 [US3] Update `backend/src/schemas/org.py` (`OrgItemOut`) to include `assigned_user_count`, `open_ticket_count`, `warning` (depends on T031)
- [X] T036 [US3] In `frontend/src/features/org/OrgOverviewPage.tsx`, display assignment-summary counts per department/branch and show a confirm-with-warning modal before deactivating one with active assignments (depends on T031, T035)
- [X] T037 [P] [US3] Add department/branch filter controls to `frontend/src/features/tickets/TicketListPage.tsx` (depends on T032)
- [X] T038 [P] [US3] Add department/branch filter controls to `frontend/src/features/customers/CustomerListPage.tsx` (depends on T033)
- [X] T039 [P] [US3] Add department/branch filter controls alongside the existing date-range filter on each report page under `frontend/src/features/reports/` (depends on T034)
- [X] T040 [US3] Add org-filter i18n keys (department/branch filter labels, assignment-summary labels, deactivation-warning copy) to `frontend/src/locales/en/translation.json` and `ar/translation.json`

**Checkpoint**: User Stories 1–3 all work independently per quickstart.md Scenario 3.

---

## Phase 6: User Story 4 - Custom Branding (Priority: P4)

**Goal**: An admin configures a logo and primary color that apply across the application
shell, customer portal, and outbound email, with graceful fallback to default branding.

**Independent Test**: Upload a logo + color, confirm it appears on the (logged-out) login
screen and in a sent email; remove it and confirm clean fallback, per quickstart.md
Scenario 4.

### Implementation for User Story 4

- [X] T041 [US4] Implement `GET /api/branding` (public, no auth) and `PATCH /api/branding` (`require_permission("config:manage")`, multipart) in `backend/src/routers/branding.py` per contracts/branding-api.md (depends on T005)
- [X] T042 [US4] Register `branding.router` in `backend/src/main.py` (depends on T041)
- [X] T043 [US4] Extend `backend/src/services/email_service.py`'s `send_plain_email` (or add a new `send_branded_email`) to build a `multipart/alternative` message with an HTML part (inline CID-referenced logo, `primary_color_hex` accent) when branding is configured, always keeping the existing plain-text part per research.md (depends on T005)
- [X] T044 [US4] Create `frontend/src/app/ThemeProvider.tsx`: fetches `GET /api/branding` once at app load (no auth required), sets `--brand-primary`/`--brand-primary-contrast` CSS custom properties on `document.documentElement`, falls back to default values when `logo_url`/`primary_color_hex` are `null` (depends on T041)
- [X] T045 [US4] Wrap the app root with `ThemeProvider` and apply the CSS variables (via Tailwind arbitrary-value syntax, e.g. `bg-[var(--brand-primary)]`) to the nav bar, primary CTA buttons, login screen accent, and portal header, per research.md's bounded "brand surfaces" scope (depends on T044)
- [X] T046 [US4] Add default CSS custom property fallback values to `frontend/src/index.css` (depends on T044)
- [X] T047 [US4] Create `frontend/src/features/admin/api.ts` additions (get/update branding, multipart upload) and `frontend/src/features/admin/BrandingSettingsPage.tsx` (logo upload with type/size validation feedback, color picker, live preview, remove-logo/remove-color actions) (depends on T041)
- [X] T048 [US4] Add `/admin/branding` route in `frontend/src/app/router.tsx` wrapped with `<ProtectedRoute requires="config:manage" />`, plus a nav entry in `LandingPage.tsx` (depends on T047)
- [X] T049 [US4] Add branding i18n keys (upload labels, validation errors, remove confirmation) to `frontend/src/locales/en/translation.json` and `ar/translation.json`

**Checkpoint**: All four user stories are independently functional per quickstart.md Scenario 4.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all four stories.

- [X] T050 Run `docker compose up` from a clean volume; confirm migration `0011` and the seeded default `BrandingConfiguration` row apply cleanly on first boot — ran `docker compose up -d --build` against the dev volume (docker access now available via `docker` group membership, no destructive `-v` wipe performed). `docker compose logs backend` confirmed `Running upgrade 0010 -> 0011, platform polish: branding_configuration` with no errors; `GET /api/branding` immediately returned the seeded default row (`logo_url: null, primary_color_hex: null`) confirming `seed_branding_configuration()` ran on startup.
- [X] T051 Execute quickstart.md Scenarios 1–4 end-to-end against the running stack — Scenarios 3 and 4 fully executed via curl against the live stack; Scenarios 1–2 (i18n/RTL, responsive) rely on the sweep passes' own verification (tsc/build/parity checks) plus static code confirmation, not a live browser walkthrough, since no browser automation tool was available in this pass. **Scenario 3**: created a department via API → `assigned_user_count`/`open_ticket_count` present from creation (0/0) → created a ticket assigned to it → count live-updated to `open_ticket_count: 1` → `GET /api/tickets?department_id=...` correctly filtered to just that ticket → `PATCH .../{id} {"is_active": false}` succeeded AND returned a non-null `warning: {open_ticket_count: 1}` → confirmed the ticket's `department_id` was preserved after deactivation (FR-011 fully satisfied — warned, not blocked, not cleared). **Scenario 4**: `GET /api/branding` public with no auth header → 200 default state → `PATCH /api/branding` (multipart, PNG logo + color) as Admin → `GET /api/branding` reflects both, `GET /api/branding/logo` serves valid PNG bytes → invalid-type upload correctly rejected with 422 and branding left unchanged (no partial state) → `remove_logo`/`remove_color` reverted cleanly to `null`/`null` and the logo endpoint correctly 404s afterward → confirmed via `audit-log?entity_type=branding_configuration` that every branding change is captured with accurate before/after diffs → confirmed the `send_html_email` message structure directly (mocking `aiosmtplib.send`): with branding configured it builds `multipart/alternative` → `text/plain` + `multipart/related` → `text/html` + inline `image/png`; with no branding configured it falls back to the exact original plain-text-only message (zero regression). **Found and fixed one real bug during this run**: the logo-serving endpoint (`GET /api/branding/logo`) returned `Content-Type: application/octet-stream` instead of the actual image type, because uploaded logo files were stored under an extensionless UUID key. Fixed by having `branding_service._save_logo_file` append the correct extension based on the validated content-type (`.png`/`.jpg`/`.svg`), and `routers/branding.py` now derives `media_type` via `mimetypes.guess_type` on the stored path — verified `GET /api/branding/logo` now returns `Content-Type: image/png` correctly.
- [X] T052 [P] Run `frontend/scripts/check-i18n-parity.mjs` one final time across the full translation files as a completeness gate — `OK: en/ar translation files have matching leaf keys (643 keys each)`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Setup (T001-T003) — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational completion. No dependency on
  US2/US3/US4 — a pure frontend sweep.
- **User Story 2 (Phase 4)**: Depends on Foundational completion. Independent of US1/US3/US4,
  though editing the same files as US1 in many cases — sequence US2's tasks after the
  corresponding US1 task for the same feature area to avoid merge conflicts (e.g. T023 after
  T012), not because of a functional dependency.
- **User Story 3 (Phase 5)**: Depends on Foundational completion (T007-T010). Independent of
  US1/US2/US4.
- **User Story 4 (Phase 6)**: Depends on Foundational completion (T005). Independent of
  US1/US2/US3.
- **Polish (Phase 7)**: Depends on all four user stories being complete.

### Parallel Opportunities

- Foundational tasks T004, T007, T008, T009, T010 can run in parallel (different files);
  T005/T006 depend on T002/T004.
- All of US1's per-feature-area tasks (T011-T021) can run in parallel — different files, no
  cross-dependency.
- All of US2's per-feature-area tasks (T023-T030) can run in parallel with each other, but
  each should be sequenced after its US1 counterpart touching the same files (see note above).
- Within US3, T032-T034 (backend query params, 3 different files) run in parallel; T037-T039
  (frontend filters, 3 different files) run in parallel once their respective backend task is
  done.
- US3 and US4 can proceed fully in parallel with each other (disjoint files) and with US1/US2
  once Foundational is complete, team capacity permitting.

---

## Parallel Example: User Story 1 sweep

```bash
# Once Foundational is done, launch the full i18n/RTL sweep together:
Task: "Audit & fix i18n/RTL in frontend/src/features/tickets/"
Task: "Audit & fix i18n/RTL in frontend/src/features/customers/"
Task: "Audit & fix i18n/RTL in frontend/src/features/reports/"
Task: "Audit & fix i18n/RTL in frontend/src/features/admin/"
Task: "Audit & fix i18n/RTL in frontend/src/features/portal/"
# ...remaining feature areas (T011, T014-T017, T020-T021)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (critical — blocks all stories).
3. Complete Phase 3: User Story 1 (complete bilingual & RTL coverage).
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently.
5. Deploy/demo if ready — closes the largest usability gap for the product's bilingual
   audience.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. User Story 1 → validate via quickstart.md Scenario 1 → demo (MVP).
3. User Story 2 → validate via quickstart.md Scenario 2 → demo.
4. User Story 3 → validate via quickstart.md Scenario 3 → demo.
5. User Story 4 → validate via quickstart.md Scenario 4 → demo.
6. Polish phase → full quickstart.md pass + clean-volume `docker compose up` verification.

---

## Notes

- [P] tasks touch different files with no completed-task dependency between them.
- US1 and US2 both edit the same feature-area files at different times (i18n/RTL fixes,
  then responsive fixes) — sequence US2's task for a feature area after US1's task for the
  same area, per the Phase Dependencies note, to avoid merge conflicts.
- No dedicated test tasks were generated (not requested by spec.md); `quickstart.md` serves
  as the acceptance-test script, executed in Phase 7.
- Commit after each task or logical group; stop at any checkpoint to validate a story
  independently before proceeding.
