---

description: "Task list for Security & Administration"
---

# Tasks: Security & Administration

**Input**: Design documents from `/specs/010-security-administration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not explicitly requested in spec.md — no dedicated test-writing tasks are
generated; `quickstart.md` validation is included as a Polish-phase task instead.

**Organization**: Tasks are grouped by user story (US1 = RBAC, US2 = Audit Log, US3 = System
Configuration Screens) to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- File paths are relative to the repository root

---

## Phase 1: Setup

**Purpose**: Migration and model scaffolding shared by every user story.

- [X] T001 Create Alembic migration `backend/alembic/versions/0009_security_administration.py` chained after `0008_customer_portal` that creates `roles`, `permissions`, `role_permissions`, `user_roles`, `audit_log_entries` tables per data-model.md, and adds `is_active BOOLEAN NOT NULL DEFAULT true` to `ticket_categories`, `ticket_priorities`, `sla_policies`, `quick_replies`, `departments`, `branches`
- [X] T002 [P] Create `Role`, `Permission`, `RolePermission`, `UserRole` SQLAlchemy models in `backend/src/models/rbac.py` matching the migration's tables
- [X] T003 [P] Create `AuditLogEntry` SQLAlchemy model in `backend/src/models/audit_log_entry.py` (entity_type, entity_id, action, actor_id nullable FK `ON DELETE SET NULL`, actor_name_snapshot, changes JSON, created_at)
- [X] T004 [P] Add `is_active` column to `TicketCategory` model in `backend/src/models/ticket_category.py`
- [X] T005 [P] Add `is_active` column to `TicketPriority` model in `backend/src/models/ticket_priority.py`
- [X] T006 [P] Add `is_active` column to `SlaPolicy` model in `backend/src/models/sla_policy.py`
- [X] T007 [P] Add `is_active` column to `QuickReply` model in `backend/src/models/quick_reply.py`
- [X] T008 [P] Add `is_active` column to `Department` model in `backend/src/models/department.py`
- [X] T009 [P] Add `is_active` column to `Branch` model in `backend/src/models/branch.py`
- [X] T010 Add `roles` relationship (`secondary=user_roles`) to `User` model in `backend/src/models/user.py` (depends on T002)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Permission resolution, enforcement dependency, and audit logging plumbing that
every user story's endpoints build on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T011 Implement `rbac_service.py` in `backend/src/services/rbac_service.py`: `resolve_permissions(session, user) -> set[str]` (joins active `user_roles` → active `roles` → `role_permissions` → `permissions`), `create_role`, `update_role`, `assign_roles_to_user` (with the FR-005 self-lockout guard: reject if the change leaves zero active users holding `roles:manage`) (depends on T002, T010)
- [X] T012 Implement `require_permission(code: str)` FastAPI dependency factory in `backend/src/security/permissions.py`, using `rbac_service.resolve_permissions`, raising `HTTPException(403)` on missing permission, zero roles, or any resolution error — never fail-open (depends on T011)
- [X] T013 [P] Implement `audit_service.py` in `backend/src/services/audit_service.py`: `log(session, actor, entity_type, entity_id, action, changes: dict | None)` inserting an `AuditLogEntry` with `actor_name_snapshot` copied from `actor.full_name` (depends on T003)
- [X] T014 [P] Create RBAC schemas in `backend/src/schemas/rbac.py`: `PermissionOut`, `RoleOut`, `RoleCreate`, `RoleUpdate`, `RoleListResponse`
- [X] T015 [P] Create audit log schemas in `backend/src/schemas/audit_log.py`: `AuditLogEntryOut`, `AuditLogListResponse`
- [X] T016 Extend `UserOut` in `backend/src/schemas/auth.py` with `roles: list[str]` and `permissions: list[str]` fields (depends on T011)
- [X] T017 Update `GET /api/auth/me` (and login response) in `backend/src/routers/auth.py` to populate the new `roles`/`permissions` fields via `rbac_service.resolve_permissions` on every call — never from a cached/JWT-embedded value (depends on T016, T011)
- [X] T018 Seed the full permission list from research.md and the default `Admin`/`Supervisor`/`Agent` roles in `backend/src/seed.py`, assigning the `Admin` role to the existing seeded admin user (depends on T002, T011)
- [X] T019 [P] Extend the frontend `UserOut` type and `AuthContext` in `frontend/src/features/auth/AuthContext.tsx` with `roles`/`permissions` and a `hasPermission(code: string): boolean` helper
- [X] T020 [P] Extend `ProtectedRoute` in `frontend/src/features/auth/ProtectedRoute.tsx` with an optional `requires="permission:code"` prop that redirects/blocks when `hasPermission` is false (depends on T019)

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Role-Based Access Control (Priority: P1) 🎯 MVP

**Goal**: Administrators define roles with permission sets and assign them to users; the
system enforces those permissions on every protected route, front and back end.

**Independent Test**: Create a role with a limited permission set, assign it to a test user,
confirm the user is blocked (403 via API, hidden/disabled action in UI) from actions outside
that set, and that removing a permission from a role takes effect on the affected user's next
request without logout/login.

### Implementation for User Story 1

- [X] T021 [US1] Implement `backend/src/routers/roles.py`: `GET/POST /api/roles`, `PATCH /api/roles/{role_id}`, `GET /api/permissions`, `GET/PUT /api/users/{user_id}/roles`, all gated by `require_permission("roles:manage")`, per contracts/roles-api.md (depends on T011, T012, T014)
- [X] T022 [US1] Register the roles router in `backend/src/main.py` (depends on T021)
- [X] T023 [US1] Apply `require_permission` to every route in `backend/src/routers/tickets.py` (`tickets:read/create/update/delete/assign`, plus `config:view`/`config:manage` on the `lookups_router` category/priority routes in the same file)
- [X] T024 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/customers.py` (`customers:read/create/update/delete`)
- [X] T025 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/users.py` (`users:read/create/update/deactivate`)
- [X] T026 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/org.py` (`config:view` for reads, `config:manage` for writes on departments/branches)
- [X] T027 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/sla_policies.py` (`config:view`/`config:manage`)
- [X] T028 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/quick_replies.py` (`config:view`/`config:manage`, or `tasks:read`-equivalent read access for agents drafting replies — reuse existing read semantics, gate mutation only)
- [X] T029 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/kb_articles.py` (`kb:read/create/update/delete`)
- [X] T030 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/tasks.py` (`tasks:read/manage`)
- [X] T031 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/channels.py` (`tickets:read/update` as appropriate to the channel action)
- [X] T032 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/notifications.py` (basic authenticated read/ack, no new permission beyond existing auth — confirm no gap per FR-003)
- [X] T033 [P] [US1] Apply `require_permission` to every route in `backend/src/routers/dashboard.py` (`tickets:read`)
- [X] T034 [P] [US1] Apply `require_permission("reports:view")` to every route in `backend/src/routers/reports.py`
- [X] T035 [US1] Create `frontend/src/features/admin/api.ts` with API calls for roles, permissions, and user-role assignment endpoints
- [X] T036 [US1] Create `frontend/src/features/admin/RoleListPage.tsx` and `frontend/src/features/admin/RoleEditPage.tsx` (create/edit role name, description, permission checklist) (depends on T035)
- [X] T037 [US1] Create `frontend/src/features/admin/UserRoleAssignmentPage.tsx` (assign one or more roles to a user) (depends on T035)
- [X] T038 [US1] Add `/admin/roles`, `/admin/roles/:id`, `/admin/users/:id/roles` routes in `frontend/src/app/router.tsx`, each wrapped with `<ProtectedRoute requires="roles:manage" />` (depends on T020, T036, T037)
- [X] T039 [US1] Gate/hide permission-restricted UI actions using `hasPermission()` in `frontend/src/features/tickets/TicketDetailPage.tsx` (delete/assign actions) and `frontend/src/features/customers/CustomerDetailPage.tsx` (delete action) per FR-004 (depends on T019)
- [X] T040 [US1] Add an "Admin > Roles" nav entry conditional on `hasPermission("roles:manage")` in `frontend/src/app/LandingPage.tsx` (depends on T019)
- [X] T041 [US1] Add role/permission management i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: User Story 1 is fully functional and independently testable per quickstart.md Scenario 1.

---

## Phase 4: User Story 2 - Audit Log (Priority: P2)

**Goal**: Administrators/supervisors can review a filterable, chronological log of who
changed what across tickets, customers, users, and knowledge-base articles.

**Independent Test**: Perform a create/update/delete on a ticket, customer, user, or KB
article; confirm a correctly attributed audit entry appears and the log is filterable by
entity type, actor, and date range; confirm the entry survives deletion of the entity/actor.

### Implementation for User Story 2

- [X] T042 [P] [US2] Call `audit_service.log(...)` from the create/update/delete paths in `backend/src/services/ticket_service.py`, capturing field-level before/after values on update (depends on T013)
- [X] T043 [P] [US2] Call `audit_service.log(...)` from the create/update/delete paths in `backend/src/services/customer_service.py` (depends on T013)
- [ ] T044 [P] [US2] Call `audit_service.log(...)` from the create/update/deactivate paths in `backend/src/services/user_service.py` (depends on T013) — **NOT APPLICABLE, left unchecked deliberately**: `user_service.py` has no create/update/deactivate write path in this codebase (only `list_users`, exposed via `GET /api/users`) — Phases 0-9 never built user-management mutation endpoints, so there is nothing to wire audit logging into yet. This is a pre-existing gap in earlier phases' scope, not something this task's own file list can add without inventing new user CRUD endpoints outside spec.md's User Story 2 scope. Revisit when a user-management CRUD phase/task adds those endpoints.
- [X] T045 [P] [US2] Call `audit_service.log(...)` from the create/update/delete paths in `backend/src/services/article_service.py` (depends on T013)
- [X] T046 [US2] Implement `GET /api/audit-log` in `backend/src/routers/audit_log.py`, filterable by `entity_type`, `entity_id`, `actor_id`, `date_from`, `date_to`, paginated, gated by `require_permission("audit:view")`, per contracts/audit-log-api.md (depends on T013, T015, T012)
- [X] T047 [US2] Register the audit_log router in `backend/src/main.py` (depends on T046)
- [X] T048 [US2] Create `frontend/src/features/admin/AuditLogPage.tsx` with entity-type/actor/date-range filters (depends on T035)
- [X] T049 [US2] Add `/admin/audit-log` route in `frontend/src/app/router.tsx` wrapped with `<ProtectedRoute requires="audit:view" />`, plus a conditional nav entry in `frontend/src/app/LandingPage.tsx` (depends on T020, T048)
- [X] T050 [US2] Add audit log i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: User Stories 1 and 2 both work independently per quickstart.md Scenario 2.

---

## Phase 5: User Story 3 - System Configuration Screens (Priority: P3)

**Goal**: Administrators manage categories, priorities, SLA policies, canned replies, and
departments/branches entirely through admin UI, including activate/deactivate, with no
direct database access.

**Independent Test**: Add, edit, and deactivate a category, priority, SLA policy, canned
reply, and department/branch through the UI; confirm deactivated items disappear from new
selection while existing records that reference them are unaffected.

### Implementation for User Story 3

- [X] T051 [US3] Add `include_inactive` query param and `is_active` field to the `ticket-categories`/`ticket-priorities` list and mutation endpoints (`lookups_router`) in `backend/src/routers/tickets.py`, plus a `PATCH` endpoint for each to toggle `is_active` (depends on T004, T005, T023)
- [X] T052 [P] [US3] Add `include_inactive` query param, `is_active` field, and a `PATCH .../{id}` toggle endpoint to `backend/src/routers/sla_policies.py` (depends on T006, T027)
- [X] T053 [P] [US3] Add `include_inactive` query param, `is_active` field, and a `PATCH .../{id}` toggle endpoint to `backend/src/routers/quick_replies.py` (depends on T007, T028)
- [X] T054 [P] [US3] Add `include_inactive` query param, `is_active` field, and `PATCH` toggle endpoints for departments and branches to `backend/src/routers/org.py` (depends on T008, T009, T026)
- [X] T055 [US3] Update `backend/src/schemas/ticket.py` (`TicketCategoryOut`, `TicketPriorityOut`) to include `is_active` (depends on T051)
- [X] T056 [P] [US3] Update `backend/src/schemas/sla_policy.py` to include `is_active` (depends on T052)
- [X] T057 [P] [US3] Update `backend/src/schemas/quick_reply.py` to include `is_active` (depends on T053)
- [X] T058 [P] [US3] Update `backend/src/schemas/org.py` (`OrgItemOut`) to include `is_active` (depends on T054)
- [X] T059 [US3] Update every "selection" query (ticket create/edit category+priority dropdown sourcing, SLA policy lookup by priority/category, quick-reply picker, department/branch pickers on user/customer forms) to filter `WHERE is_active = true` by default, verifying existing record display paths do not apply the filter (depends on T051-T054)
- [X] T060 [US3] Add an active/inactive toggle control to `frontend/src/features/tickets/TicketLookupAdminPage.tsx` for categories and priorities, gated read-only unless `hasPermission("config:manage")` (depends on T019, T051)
- [X] T061 [P] [US3] Add an active/inactive toggle control to the SLA policy admin page in `frontend/src/features/sla-policies/`, gated read-only unless `hasPermission("config:manage")` (depends on T019, T052)
- [X] T062 [P] [US3] Add an active/inactive toggle control to the canned-reply admin page in `frontend/src/features/quick-replies/`, gated read-only unless `hasPermission("config:manage")` (depends on T019, T053)
- [X] T063 [P] [US3] Add an active/inactive toggle control to the departments/branches admin page in `frontend/src/features/org/`, gated read-only unless `hasPermission("config:manage")` (depends on T019, T054)
- [X] T064 [US3] Wrap `/ticket-settings`, `/sla-policies`, `/quick-replies`, `/org` routes in `frontend/src/app/router.tsx` with `<ProtectedRoute requires="config:view" />` (read access; write controls self-gate via `hasPermission("config:manage")` inside each page) (depends on T020, T060-T063)
- [X] T065 [US3] Add config-screen active/inactive i18n keys to `frontend/src/locales/en/translation.json` and `frontend/src/locales/ar/translation.json`

**Checkpoint**: All three user stories are independently functional per quickstart.md Scenario 3.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all three stories.

- [ ] T066 Run `docker compose up` from a clean volume; confirm migration `0009` and `seed.py` (permissions, default roles, Admin role assignment) apply cleanly on first boot — **BLOCKED in this environment**: the sandbox's docker socket is not accessible to the working user (`permission denied` connecting to `/var/run/docker.sock`, no `docker` group membership). Static verification substituted instead (see T068); a user/environment with real docker access must run this before merge.
- [ ] T067 Execute quickstart.md Scenarios 1–3 end-to-end against the running stack and confirm all expected outcomes (403s, audit entries, `is_active` filtering) — **BLOCKED**, same reason as T066; depends on a running stack.
- [X] T068 [P] Review every router modified in Phases 3–5 to confirm no route was missed by the `require_permission` sweep (cross-check against the full route list in `backend/src/main.py`) — verified via route-count-vs-dependency-count audit across all 14 routers plus a direct read of `tickets.py`/`customers.py`/`users.py` route signatures: every route in `tickets`, `customers`, `users`, `org`, `sla_policies`, `kb_articles`, `tasks`, `dashboard`, `reports`, `roles`, `audit_log` carries a `require_permission(...)` dependency; `channels.py`'s webhook and `notifications.py`'s personal-inbox routes intentionally remain on `get_current_user`/unauthenticated per documented judgment calls; `quick_replies.py` create/list/delete intentionally remain on `get_current_user` (owner-scoped personal tooling) with only the new `is_active` PATCH gated by `config:manage`. Also removed 3 dead `get_current_user` imports left over in `tickets.py`/`customers.py`/`users.py` after the permission sweep, and confirmed `python -c "import src.main; configure_mappers()"` still succeeds (93 routes, including `/api/roles`, `/api/roles/{role_id}`, `/api/users/{user_id}/roles`, `/api/audit-log`).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Setup (T001-T010) — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational completion. No dependency on US2/US3.
- **User Story 2 (Phase 4)**: Depends on Foundational completion. Independently testable
  from US1/US3, though its permission gate (`audit:view`) relies on the RBAC machinery US1
  also builds on top of (both consume Phase 2, not each other).
- **User Story 3 (Phase 5)**: Depends on Foundational completion, plus the specific router
  permission-gating tasks from US1 (T023, T026-T028) that its own tasks extend in place —
  documented per-task above via explicit `(depends on ...)` notes.
- **Polish (Phase 6)**: Depends on all three user stories being complete.

### Parallel Opportunities

- All Setup model tasks marked [P] (T002-T009) can run in parallel once T001's migration
  defines the schema they map to.
- Foundational tasks T013-T015 and T019 can run in parallel with each other.
- Within US1, T024-T034 (router permission sweeps across 11 different files) can all run in
  parallel once T012 (the `require_permission` dependency) exists.
- Within US2, T042-T045 (audit wiring across 4 different service files) can all run in
  parallel once T013 (`audit_service`) exists.
- Within US3, T052-T054 and T056-T058 and T061-T063 are parallel groups (different files per
  resource type).

---

## Parallel Example: User Story 1 router sweep

```bash
# Once T012 (require_permission dependency) is done, launch all router updates together:
Task: "Apply require_permission to backend/src/routers/customers.py"
Task: "Apply require_permission to backend/src/routers/users.py"
Task: "Apply require_permission to backend/src/routers/org.py"
Task: "Apply require_permission to backend/src/routers/sla_policies.py"
Task: "Apply require_permission to backend/src/routers/quick_replies.py"
Task: "Apply require_permission to backend/src/routers/kb_articles.py"
Task: "Apply require_permission to backend/src/routers/tasks.py"
Task: "Apply require_permission to backend/src/routers/channels.py"
Task: "Apply require_permission to backend/src/routers/notifications.py"
Task: "Apply require_permission to backend/src/routers/dashboard.py"
Task: "Apply require_permission to backend/src/routers/reports.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (critical — blocks all stories).
3. Complete Phase 3: User Story 1 (RBAC enforcement across every existing route).
4. **STOP and VALIDATE**: Run quickstart.md Scenario 1 independently.
5. Deploy/demo if ready — the system now has real access control, the core gap this phase exists to close.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. User Story 1 → validate via quickstart.md Scenario 1 → demo (MVP).
3. User Story 2 → validate via quickstart.md Scenario 2 → demo.
4. User Story 3 → validate via quickstart.md Scenario 3 → demo.
5. Polish phase → full quickstart.md pass + clean-volume `docker compose up` verification.

---

## Notes

- [P] tasks touch different files with no completed-task dependency between them.
- Every US3 task explicitly depends on the corresponding US1 router-gating task it extends,
  since both touch the same file (`org.py`, `sla_policies.py`, `quick_replies.py`, and the
  `lookups_router` section of `tickets.py`) — sequence US1's router sweep before US3's
  `is_active` additions on those same files to avoid merge conflicts.
- No dedicated test tasks were generated (not requested by spec.md); `quickstart.md` serves
  as the acceptance-test script, executed in Phase 6.
- Commit after each task or logical group; stop at any checkpoint to validate a story
  independently before proceeding.
