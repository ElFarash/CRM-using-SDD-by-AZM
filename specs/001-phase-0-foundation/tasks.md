---
description: "Task list template for feature implementation"
---

# Tasks: Phase 0 — Foundation

**Input**: Design documents from `/specs/001-phase-0-foundation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Paths follow the web-application layout from plan.md: `backend/src/`, `frontend/src/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create backend project skeleton (`backend/src/`, `backend/alembic/`, `backend/tests/`) per plan.md structure
- [X] T002 Create frontend project skeleton (`frontend/src/app/`, `frontend/src/features/`, `frontend/src/locales/`, `frontend/src/shared/`) per plan.md structure
- [X] T003 [P] Initialize backend Python project with FastAPI, SQLAlchemy 2.0 (async), asyncpg, Alembic, `passlib[bcrypt]`, `python-jose`, uvicorn, pytest, httpx in `backend/pyproject.toml`
- [X] T004 [P] Initialize frontend project with React, TypeScript, Vite, React Query, react-i18next, Tailwind CSS in `frontend/package.json`
- [X] T005 [P] Create root `docker-compose.yml` defining `backend` (host port 8002), `frontend` (host port 5732), and `postgres` services
- [X] T006 [P] Create `.env.example` with `DATABASE_URL`, `JWT_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
- [X] T007 [P] Create `backend/Dockerfile` for the FastAPI service
- [X] T008 [P] Create `frontend/Dockerfile` for the Vite/React service
- [X] T009 [P] Configure backend linting/formatting (ruff/black) in `backend/pyproject.toml`
- [X] T010 [P] Configure frontend linting/formatting (eslint/prettier) in `frontend/.eslintrc.cjs` and `frontend/.prettierrc`

**Checkpoint**: Repo builds and `docker compose up` starts empty shells for all services.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T011 Configure async SQLAlchemy engine and session factory in `backend/src/db.py`
- [X] T012 Implement settings loader reading from `.env` in `backend/src/config.py`
- [X] T013 Initialize async Alembic environment in `backend/alembic/env.py`
- [X] T014 [P] Create `User` SQLAlchemy model (per data-model.md) in `backend/src/models/user.py`
- [X] T015 [P] Create `Department` SQLAlchemy model (per data-model.md) in `backend/src/models/department.py`
- [X] T016 [P] Create `Branch` SQLAlchemy model (per data-model.md) in `backend/src/models/branch.py`
- [X] T017 Generate the initial Alembic migration creating `users`, `departments`, `branches` tables in `backend/alembic/versions/` (depends on T013–T016)
- [X] T018 [P] Implement password hashing/verification helpers (bcrypt via passlib, per research.md) in `backend/src/security/hashing.py`
- [X] T019 [P] Implement JWT encode/decode helpers (HS256, 30-minute expiry, per research.md) in `backend/src/security/jwt.py`
- [X] T020 Implement FastAPI app entrypoint with router registration and CORS config in `backend/src/main.py` (depends on T011, T012)
- [X] T021 Implement idempotent seed-admin bootstrap (creates account from `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` if none exists) in `backend/src/seed.py`, invoked on backend startup (depends on T014, T018)
- [X] T022 [P] Create React app shell with router and root layout container in `frontend/src/app/App.tsx` and `frontend/src/app/router.tsx`
- [X] T023 [P] Configure Tailwind base styles and a `dir`-aware root layout container in `frontend/tailwind.config.ts` and `frontend/src/app/App.tsx`

**Checkpoint**: Foundation ready — database, auth primitives, and both app shells exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Secure Sign-In (Priority: P1) 🎯 MVP

**Goal**: A user can sign in with valid credentials, is denied on invalid/inactive credentials
with a generic message, reaches an authenticated landing area, and can sign out.

**Independent Test**: Sign in with the seeded admin account, confirm the landing area loads;
sign out; attempt sign-in with a wrong password and confirm the generic rejection.

### Implementation for User Story 1

- [X] T024 [P] [US1] Create auth Pydantic schemas (`LoginRequest`, `TokenResponse`, `UserOut`) per contracts/auth.md in `backend/src/schemas/auth.py`
- [X] T025 [US1] Implement `AuthService` (authenticate, issue token, get current user, reject inactive accounts) in `backend/src/services/auth_service.py` (depends on T014, T018, T019)
- [X] T026 [US1] Implement auth router: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` per contracts/auth.md in `backend/src/routers/auth.py` (depends on T024, T025)
- [X] T027 [US1] Wire auth router into the FastAPI app in `backend/src/main.py` (depends on T020, T026)
- [X] T028 [P] [US1] Create frontend auth API client and React Query hooks (`login`, `logout`, `me`) in `frontend/src/features/auth/api.ts`
- [X] T029 [P] [US1] Create the login page/form in `frontend/src/features/auth/LoginPage.tsx`
- [X] T030 [US1] Implement token storage (in-memory + localStorage, per research.md) and an auth context/provider in `frontend/src/features/auth/AuthContext.tsx` (depends on T028)
- [X] T031 [US1] Implement a protected-route wrapper and the authenticated landing page in `frontend/src/features/auth/ProtectedRoute.tsx` and `frontend/src/app/LandingPage.tsx` (depends on T030)
- [X] T032 [US1] Wire login → landing → logout flow into the app router in `frontend/src/app/router.tsx` (depends on T029, T031)

**Checkpoint**: User Story 1 is fully functional and independently testable (sign-in, sign-out, generic-error, session expiry all covered by contracts/auth.md and quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Bilingual, RTL-Aware Experience (Priority: P2)

**Goal**: A user can switch between Arabic and English; the layout mirrors to RTL/LTR
accordingly; the language preference persists across sign-ins.

**Independent Test**: Toggle language on the login and landing screens; confirm text and
direction switch; sign out/in and confirm the preference is remembered.

### Implementation for User Story 2

- [X] T033 [P] [US2] Add `PATCH /api/auth/me/language` schema and endpoint per contracts/auth.md in `backend/src/schemas/auth.py` and `backend/src/routers/auth.py` (depends on T026)
- [X] T034 [US2] Add an `update_preferred_language` method to `AuthService` in `backend/src/services/auth_service.py` (depends on T025)
- [X] T035 [P] [US2] Initialize react-i18next configuration with `en`/`ar` resource loading in `frontend/src/app/i18n.ts`
- [X] T036 [P] [US2] Create the English translation resource file in `frontend/src/locales/en/translation.json`
- [X] T037 [P] [US2] Create the Arabic translation resource file in `frontend/src/locales/ar/translation.json`
- [X] T038 [US2] Implement a language-switcher component in `frontend/src/shared/LanguageSwitcher.tsx` (depends on T035)
- [X] T039 [US2] Wire `dir="ltr"|"rtl"` switching on the root HTML element based on active language in `frontend/src/app/App.tsx` (depends on T035)
- [X] T040 [US2] Persist the language preference via the `PATCH` endpoint on switch, with a `localStorage` cache for pre-auth rendering, in `frontend/src/features/auth/api.ts` (depends on T033, T038)
- [X] T041 [US2] Apply translations to the Login and Landing pages in `frontend/src/features/auth/LoginPage.tsx` and `frontend/src/app/LandingPage.tsx` (depends on T036, T037)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Organizational Structure Ready for Later Phases (Priority: P3)

**Goal**: A signed-in administrator can view the current Departments and Branches, with a
clear empty state when none are configured.

**Independent Test**: Navigate to the Departments/Branches overview after sign-in and confirm
the list (or empty state) renders correctly within two navigation actions.

### Implementation for User Story 3

- [X] T042 [P] [US3] Create org Pydantic schemas (`DepartmentOut`, `BranchOut`, list response) per contracts/org.md in `backend/src/schemas/org.py`
- [X] T043 [US3] Implement `OrgService` (`list_departments`, `list_branches`) in `backend/src/services/org_service.py` (depends on T015, T016)
- [X] T044 [US3] Implement org router: `GET /api/org/departments`, `GET /api/org/branches` per contracts/org.md in `backend/src/routers/org.py` (depends on T042, T043)
- [X] T045 [US3] Wire org router into the FastAPI app in `backend/src/main.py` (depends on T020, T044)
- [X] T046 [P] [US3] Create the org API client and React Query hooks in `frontend/src/features/org/api.ts`
- [X] T047 [P] [US3] Create the Departments/Branches overview page with empty-state handling in `frontend/src/features/org/OrgOverviewPage.tsx` (depends on T046)
- [X] T048 [US3] Add a navigation link from the landing page to the org overview (reachable within 2 clicks) in `frontend/src/app/LandingPage.tsx` and `frontend/src/app/router.tsx` (depends on T047)

**Checkpoint**: All three user stories are independently functional (quickstart.md Scenario 3).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements and validation that span multiple user stories

- [X] T049 [P] Add sample Department/Branch seed rows (for manual quickstart validation) in `backend/src/seed.py`
- [X] T050 [P] Document the `docker compose up` flow and `.env` setup in `README.md`
- [X] T051 Run the full quickstart.md validation end-to-end via `docker compose up` (all three scenarios)
- [X] T052 [P] Review CORS and security headers configuration in `backend/src/main.py`
- [X] T053 [P] Verify no hardcoded secrets remain and all config flows through `.env` across `backend/src/config.py` and `docker-compose.yml`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–5)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP
- **User Story 2 (P2)**: Builds on the auth screens from US1 (adds language switching to
  existing Login/Landing pages) but does not require US1's implementation details beyond those
  pages existing
- **User Story 3 (P3)**: Independent of US1/US2 aside from requiring the authenticated shell
  (protected routes) from US1 to gate access to the overview page

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (T014–T016, T018–T019, T022–T023)
- Once Foundational completes, US1, US2, and US3 backend work can proceed in parallel by
  different developers, though US2 and US3 frontend work benefits from US1's pages existing
  first
- Within each story, tasks marked [P] (different files) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch these in parallel once Foundational is complete:
Task: "Create auth Pydantic schemas in backend/src/schemas/auth.py"
Task: "Create frontend auth API client and React Query hooks in frontend/src/features/auth/api.ts"
Task: "Create the login page/form in frontend/src/features/auth/LoginPage.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Secure Sign-In)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — this alone proves the system is live and securable

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. Add User Story 1 → validate via quickstart.md Scenario 1 (MVP!)
3. Add User Story 2 → validate via quickstart.md Scenario 2
4. Add User Story 3 → validate via quickstart.md Scenario 3
5. Phase 6: Polish, then full `docker compose up` validation of all scenarios together

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No dedicated test tasks were generated (not requested in spec.md); quickstart.md is the
  acceptance mechanism for this phase
- Commit after each task or logical group
- Stop at any checkpoint to validate a story independently
- Per Constitution VIII, no task in this list is "done" until verified running via
  `docker compose up`, not just local non-Docker tooling
