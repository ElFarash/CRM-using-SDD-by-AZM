# Phase 1 Data Model: Customer Management

Derived from spec.md Key Entities, refined with research.md decisions. All tables are created
via a new Alembic migration (Constitution VI), additive to the Phase 0 schema.

## Customer

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `name` | string | Required (FR-001) |
| `email` | string, unique, nullable | Optional, but unique when present (FR-002, FR-009) |
| `phone` | string, nullable | Optional |
| `company` | string, nullable | Optional (FR-001) |
| `department_id` | UUID (FK → `departments.id`), nullable | Optional scope (Constitution IV, FR-003) |
| `branch_id` | UUID (FK → `branches.id`), nullable | Optional scope (Constitution IV, FR-003) |
| `created_at` | timestamp | Server-set on insert |
| `updated_at` | timestamp | Server-set on update |

**Validation rules**: at least one of `phone`/`email` must be present at creation (FR-001);
`email`, when present, must be unique across all customers (FR-002/FR-009).

## CustomerNote

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `customer_id` | UUID (FK → `customers.id`), not null | Required |
| `text` | text | Required, non-empty (FR-010) |
| `author_id` | UUID (FK → `users.id`), not null | The agent who wrote the note |
| `created_at` | timestamp | Server-set on insert; used for chronological ordering (FR-011) |

**Notes**: read/create only in this phase — no edit/delete endpoint.

## CustomerAttachment

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `customer_id` | UUID (FK → `customers.id`), not null | Required |
| `original_filename` | string | Required (FR-012) |
| `storage_key` | string | Required; opaque key resolved by `attachment_storage.py` (research.md) |
| `content_type` | string | Required; validated against the allow-list (research.md) |
| `size_bytes` | integer | Required; validated against the 10 MB limit (FR-013, research.md) |
| `uploader_id` | UUID (FK → `users.id`), not null | The agent who uploaded the file |
| `created_at` | timestamp | Server-set on insert |

**Notes**: read/create only in this phase — no edit/delete endpoint.

## CustomerInteraction

| Field | Type | Rules |
|---|---|---|
| `id` | UUID (PK) | Generated server-side |
| `customer_id` | UUID (FK → `customers.id`), not null | Required |
| `description` | text | Required, non-empty (FR-016) |
| `author_id` | UUID (FK → `users.id`), not null | The agent who recorded the entry |
| `created_at` | timestamp | Server-set on insert; used for chronological ordering (FR-017) |

**Notes**: append-only — create/read only, no update/delete endpoint exists at all (FR-018,
research.md).

## Relationships

- `Customer` optionally references `Department` and `Branch` (Phase 0 entities) — many
  customers may share a department/branch; no reverse cardinality constraint.
- `CustomerNote`, `CustomerAttachment`, and `CustomerInteraction` each belong to exactly one
  `Customer` (many-to-one, `ON DELETE CASCADE` not required since customer deletion is out of
  scope this phase) and reference the authoring/uploading `User` (Phase 0 entity).
