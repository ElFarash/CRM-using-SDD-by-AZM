# Contract: Roles & Permissions API

Base path: `/api/roles`. All endpoints require `Depends(get_current_user)`; the specific
`require_permission(code)` gate is noted per endpoint. All request/response bodies are JSON.

## `GET /api/roles`

- **Permission**: `roles:manage` OR any authenticated user needing to see assignable roles
  in a picker — restricted to `roles:manage` for this phase (a plain agent doesn't need the
  full role list; only the admin UI does).
- **Response 200**: `RoleListResponse` — `{ "items": [RoleOut, ...] }`
  - `RoleOut`: `{ id, name, description, is_active, permissions: [PermissionOut, ...] }`
  - `PermissionOut`: `{ id, code, description }`

## `POST /api/roles`

- **Permission**: `roles:manage`
- **Request**: `RoleCreate` — `{ name, description?, permission_ids: [uuid, ...] }`
- **Response 201**: `RoleOut`
- **Errors**: 422 if `name` already exists among active roles.

## `PATCH /api/roles/{role_id}`

- **Permission**: `roles:manage`
- **Request**: `RoleUpdate` — `{ name?, description?, is_active?, permission_ids?: [uuid, ...] }`
- **Response 200**: `RoleOut`
- **Errors**: 409 if the update would leave zero active users holding `roles:manage`
  (FR-005) — message identifies this specifically so the UI can explain it, not a generic
  validation error.

## `GET /api/permissions`

- **Permission**: `roles:manage`
- **Response 200**: `{ "items": [PermissionOut, ...] }` — the full seeded, system-defined
  list, for populating the role-edit permission checklist.

## `GET /api/users/{user_id}/roles`

- **Permission**: `roles:manage`
- **Response 200**: `{ "items": [RoleOut, ...] }` — roles currently assigned to that user.

## `PUT /api/users/{user_id}/roles`

- **Permission**: `roles:manage`
- **Request**: `{ role_ids: [uuid, ...] }` — full replacement of the user's role
  assignments (simpler than incremental add/remove for a POC admin screen).
- **Response 200**: `{ "items": [RoleOut, ...] }`
- **Errors**: 409 if this is the acting admin removing their own last `roles:manage`-granting
  role, or if it would leave zero active users with `roles:manage` system-wide (FR-005 /
  self-lockout edge case).

## `GET /api/auth/me` (existing endpoint, response extended)

- **Response 200**: `UserOut` gains two fields: `roles: [string]` (role names) and
  `permissions: [string]` (resolved permission codes, union across all active roles) — this
  is how the frontend decides what to show/hide (FR-004) and is always resolved live, never
  cached in the JWT (per research.md).
