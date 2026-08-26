---
description: "Task list template for feature implementation"
---

# Tasks: Phase 1 — Customer Management

**Input**: Design documents from `/specs/002-customer-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md; no dedicated test tasks are generated. Manual
validation is covered by quickstart.md (Polish phase).

**Organization**: Tasks are grouped by user story (spec.md priorities) to enable independent
implementation and testing of each story. Paths follow the existing web-application layout from
Phase 0: `backend/src/`, `frontend/src/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Phase 1: Setup

**Purpose**: Prepare shared infrastructure this feature needs before any model/endpoint work

- [X] T001 Add an `attachments_data` named volume mounted at `/app/attachments` on the `backend` service in `docker-compose.yml`

**Checkpoint**: Compose config is ready for the new storage location.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core models, migration, and storage helper that every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create `Customer` SQLAlchemy model (per data-model.md) in `backend/src/models/customer.py`
- [X] T003 [P] Create `CustomerNote` SQLAlchemy model in `backend/src/models/customer_note.py`
- [X] T004 [P] Create `CustomerAttachment` SQLAlchemy model in `backend/src/models/customer_attachment.py`
- [X] T005 [P] Create `CustomerInteraction` SQLAlchemy model in `backend/src/models/customer_interaction.py`
- [X] T006 Generate the Alembic migration `0002_customer_management` creating `customers`, `customer_notes`, `customer_attachments`, `customer_interactions` tables (with the unique constraint on `customers.email`) in `backend/alembic/versions/` (depends on T002–T005)
- [X] T007 [P] Implement the attachment storage helper (`save(file) -> key`, `open(key) -> stream`, size/type validation per research.md) in `backend/src/services/attachment_storage.py`
- [X] T008 [P] Create base customer Pydantic schemas (`CustomerCreate`, `CustomerUpdate`, `CustomerOut`) per contracts/customers.md in `backend/src/schemas/customer.py`
- [X] T009 [P] Create the `frontend/src/features/customers/` directory with an `api.ts` stub exporting the base URL/fetch helper pattern (matching `frontend/src/features/auth/api.ts`)
- [X] T010 [P] Add a `customers` translation namespace (list/create/edit/notes/attachments/interactions keys) to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: Foundation ready — schema, storage helper, and base schemas/scaffolding exist. User story implementation can now begin.

---

## Phase 3: User Story 1 - Create and View Customers (Priority: P1) 🎯 MVP

**Goal**: An agent can create a customer, find it via search, and view its full profile.

**Independent Test**: Create a customer, confirm a duplicate-email attempt is rejected, search
for the customer by name/email/phone, and open its detail view.

### Implementation for User Story 1

- [X] T011 [US1] Implement `CustomerService.create` (enforces email uniqueness, translates the DB integrity error to the FR-002 message) in `backend/src/services/customer_service.py` (depends on T002, T006)
- [X] T012 [US1] Implement `CustomerService.list` with `q` search across name/email/phone/company via `ILIKE` (FR-004, FR-005) in `backend/src/services/customer_service.py` (depends on T011)
- [X] T013 [US1] Implement `CustomerService.get_by_id` (raises not-found) in `backend/src/services/customer_service.py` (depends on T011)
- [X] T014 [US1] Implement the customers router: `POST /api/customers`, `GET /api/customers`, `GET /api/customers/{id}` per contracts/customers.md, gated by the existing `get_current_user` dependency, in `backend/src/routers/customers.py` (depends on T008, T011–T013)
- [X] T015 [US1] Wire the customers router into the FastAPI app in `backend/src/main.py` (depends on T014)
- [X] T016 [P] [US1] Create the customers API client (`createCustomer`, `listCustomers`, `getCustomer`) in `frontend/src/features/customers/api.ts` (depends on T009)
- [X] T017 [P] [US1] Create `CustomerListPage` with a search box, results table, and an explicit "no results" empty state (FR-006) in `frontend/src/features/customers/CustomerListPage.tsx`
- [X] T018 [P] [US1] Create `CustomerCreatePage` form (name, email, phone, company, department/branch selects) with the duplicate-email error surfaced (FR-002) in `frontend/src/features/customers/CustomerCreatePage.tsx`
- [X] T019 [US1] Create `CustomerDetailPage` rendering the customer's profile section in `frontend/src/features/customers/CustomerDetailPage.tsx` (depends on T016)
- [X] T020 [US1] Wire `/customers`, `/customers/new`, `/customers/:id` routes into `frontend/src/app/router.tsx` and add a navigation link from `frontend/src/app/LandingPage.tsx` (depends on T017–T019)

**Checkpoint**: User Story 1 is fully functional and independently testable (quickstart.md Scenario 1).

---

## Phase 4: User Story 2 - Edit Customer Details (Priority: P2)

**Goal**: An agent can edit an existing customer's profile fields, with duplicate-email
protection on change.

**Independent Test**: Edit a customer's company name and confirm it persists; attempt to change
its email to one already used by another customer and confirm rejection.

### Implementation for User Story 2

- [X] T021 [US2] Implement `CustomerService.update` (enforces email uniqueness on change per FR-009, leaves original value on conflict) in `backend/src/services/customer_service.py` (depends on T011)
- [X] T022 [US2] Implement `PATCH /api/customers/{id}` per contracts/customers.md in `backend/src/routers/customers.py` (depends on T014, T021)
- [X] T023 [P] [US2] Add `updateCustomer` to `frontend/src/features/customers/api.ts` (depends on T016)
- [X] T024 [US2] Create `CustomerEditForm` (pre-filled from the current record, surfaces the email-conflict error) in `frontend/src/features/customers/CustomerEditForm.tsx` (depends on T023)
- [X] T025 [US2] Wire the edit form into `CustomerDetailPage` (edit/save toggle) in `frontend/src/features/customers/CustomerDetailPage.tsx` (depends on T019, T024)

**Checkpoint**: User Stories 1 AND 2 both work independently (quickstart.md Scenario 2).

---

## Phase 5: User Story 3 - Record Notes on a Customer (Priority: P3)

**Goal**: An agent can add and view timestamped, attributed notes on a customer.

**Independent Test**: Add a note to a customer with no notes yet (confirm empty state first),
confirm it appears attributed and timestamped, most-recent-first.

### Implementation for User Story 3

- [X] T026 [P] [US3] Create `CustomerNoteCreate`/`CustomerNoteOut` schemas per contracts/customer-notes.md in `backend/src/schemas/customer.py`
- [X] T027 [US3] Implement `CustomerNoteService` (`add_note`, `list_notes` ordered most-recent-first) in `backend/src/services/customer_note_service.py` (depends on T003, T006)
- [X] T028 [US3] Implement `POST /api/customers/{id}/notes` and `GET /api/customers/{id}/notes` per contracts/customer-notes.md in `backend/src/routers/customers.py` (depends on T026, T027)
- [X] T029 [P] [US3] Add `addNote`/`listNotes` to `frontend/src/features/customers/api.ts` (depends on T016)
- [X] T030 [US3] Create `CustomerNotes` component (list, add form, empty state per FR-011) in `frontend/src/features/customers/CustomerNotes.tsx` (depends on T029)
- [X] T031 [US3] Embed `CustomerNotes` into `CustomerDetailPage` in `frontend/src/features/customers/CustomerDetailPage.tsx` (depends on T019, T030)

**Checkpoint**: User Stories 1–3 all work independently (quickstart.md Scenario 3).

---

## Phase 6: User Story 4 - Attach Files to a Customer (Priority: P4)

**Goal**: An agent can upload a file to a customer and retrieve it later, with size/type
validation.

**Independent Test**: Upload a valid small file to a customer with no attachments yet (confirm
empty state first), confirm it's listed and downloadable; attempt an oversized/disallowed file
and confirm rejection.

### Implementation for User Story 4

- [X] T032 [P] [US4] Create `CustomerAttachmentOut` schema per contracts/customer-attachments.md in `backend/src/schemas/customer.py`
- [X] T033 [US4] Implement `CustomerAttachmentService` (`upload` using `attachment_storage.py` with size/type validation per FR-013, `list`, `get_for_download`) in `backend/src/services/customer_attachment_service.py` (depends on T004, T007)
- [X] T034 [US4] Implement `POST /api/customers/{id}/attachments`, `GET /api/customers/{id}/attachments`, and `GET /api/customers/{id}/attachments/{attachment_id}/download` per contracts/customer-attachments.md in `backend/src/routers/customers.py` (depends on T032, T033)
- [X] T035 [P] [US4] Add `uploadAttachment`/`listAttachments`/attachment download URL helper to `frontend/src/features/customers/api.ts` (depends on T016)
- [X] T036 [US4] Create `CustomerAttachments` component (upload control, list with download links, rejection message, empty state per FR-015) in `frontend/src/features/customers/CustomerAttachments.tsx` (depends on T035)
- [X] T037 [US4] Embed `CustomerAttachments` into `CustomerDetailPage` in `frontend/src/features/customers/CustomerDetailPage.tsx` (depends on T019, T036)

**Checkpoint**: User Stories 1–4 all work independently (quickstart.md Scenario 4).

---

## Phase 7: User Story 5 - View Customer Interaction History (Priority: P5)

**Goal**: An agent can manually record and view an append-only interaction history log for a
customer.

**Independent Test**: Add an interaction entry to a customer with no history yet (confirm empty
state first), confirm it appears attributed and timestamped, and confirm no edit/delete path
exists anywhere (UI or API).

### Implementation for User Story 5

- [X] T038 [P] [US5] Create `CustomerInteractionCreate`/`CustomerInteractionOut` schemas per contracts/customer-interactions.md in `backend/src/schemas/customer.py`
- [X] T039 [US5] Implement `CustomerInteractionService` (`add`, `list` chronological — no update/delete method at all, per FR-018) in `backend/src/services/customer_interaction_service.py` (depends on T005)
- [X] T040 [US5] Implement `POST /api/customers/{id}/interactions` and `GET /api/customers/{id}/interactions` per contracts/customer-interactions.md — no PATCH/DELETE route — in `backend/src/routers/customers.py` (depends on T038, T039)
- [X] T041 [P] [US5] Add `addInteraction`/`listInteractions` to `frontend/src/features/customers/api.ts` (depends on T016)
- [X] T042 [US5] Create `CustomerInteractions` component (list, add form, no edit/delete controls, empty state per FR-017) in `frontend/src/features/customers/CustomerInteractions.tsx` (depends on T041)
- [X] T043 [US5] Embed `CustomerInteractions` into `CustomerDetailPage` in `frontend/src/features/customers/CustomerDetailPage.tsx` (depends on T019, T042)

**Checkpoint**: All five user stories are independently functional (quickstart.md Scenario 5).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation and review spanning all five stories

- [X] T044 [P] Document the Phase 1 customer-management capabilities in `README.md`
- [X] T045 Run the full quickstart.md validation end-to-end via `docker compose up` (all five scenarios)
- [X] T046 [P] Review the attachment size/type limits in `backend/src/services/attachment_storage.py` match research.md (10 MB, allow-listed types)
- [X] T047 [P] Verify every new endpoint in `backend/src/routers/customers.py` is gated by `get_current_user`, consistent with the Phase 0 auth pattern


---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Stories (Phase 3–7)**: All depend on Foundational phase completion
  - Can proceed in parallel if staffed, or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — this is the MVP
- **User Story 2 (P2)**: Builds on the `CustomerDetailPage` and `CustomerService` from US1, but is independently testable once US1 exists
- **User Story 3 (P3)**: Independent of US2; only requires the `CustomerDetailPage` shell from US1 to embed into
- **User Story 4 (P4)**: Independent of US2/US3; only requires the `CustomerDetailPage` shell from US1
- **User Story 5 (P5)**: Independent of US2/US3/US4; only requires the `CustomerDetailPage` shell from US1

### Parallel Opportunities

- All Foundational tasks marked [P] can run in parallel (T002–T005, T007–T010)
- Once Foundational completes, US2, US3, US4, and US5 backend work can proceed in parallel by
  different developers (each touches its own service/schema file), converging only on the
  shared `backend/src/routers/customers.py` and `CustomerDetailPage.tsx` files
- Within each story, schema/API-client tasks marked [P] can run in parallel with each other

---

## Parallel Example: Foundational Phase

```bash
# Launch all in parallel once Setup (T001) is done:
Task: "Create Customer model in backend/src/models/customer.py"
Task: "Create CustomerNote model in backend/src/models/customer_note.py"
Task: "Create CustomerAttachment model in backend/src/models/customer_attachment.py"
Task: "Create CustomerInteraction model in backend/src/models/customer_interaction.py"
Task: "Implement attachment storage helper in backend/src/services/attachment_storage.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Create and View Customers)
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently
5. Deploy/demo if ready — agents can already create and find customers

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. Add User Story 1 → validate via quickstart.md Scenario 1 (MVP!)
3. Add User Story 2 → validate via quickstart.md Scenario 2
4. Add User Story 3 → validate via quickstart.md Scenario 3
5. Add User Story 4 → validate via quickstart.md Scenario 4
6. Add User Story 5 → validate via quickstart.md Scenario 5
7. Phase 8: Polish, then full `docker compose up` validation of all scenarios together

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
