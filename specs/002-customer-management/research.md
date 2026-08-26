# Phase 1 Research: Customer Management

The stack is fixed and already running from Phase 0 (Constitution I), so research here covers
only the new implementation decisions this feature introduces.

## Attachment Storage

- **Decision**: Store uploaded files on a local filesystem path (`/app/attachments`) inside the
  backend container, backed by a new named Docker volume (`attachments_data`) so files survive
  container recreation; the database stores only metadata (original filename, stored path/key,
  uploader, timestamp) plus a thin `attachment_storage.py` module with `save(file) -> key` and
  `open(key) -> stream` functions.
- **Rationale**: PLAN.md allows "local/S3-compatible storage"; local-with-a-thin-interface is
  the simplest POC-first choice (Constitution II) that still keeps storage swappable — a later
  phase can replace `attachment_storage.py`'s implementation with an S3 client without touching
  routers/services/models.
- **Alternatives considered**: Storing file bytes directly in PostgreSQL (`bytea`) — rejected,
  works but bloats the database and complicates backups disproportionately for a POC; real S3 /
  MinIO now — rejected as premature infrastructure for this phase (Constitution II), and not
  required until traffic/ops needs justify it.

## File Validation Limits

- **Decision**: Reject uploads over 10 MB and outside an allow-list of common types (PDF, PNG,
  JPG, DOCX, XLSX, plain text) at the API layer before writing to storage.
- **Rationale**: Satisfies FR-013 (reject empty/oversized uploads) with a simple, defensible
  default; prevents obvious abuse without building a full content-scanning pipeline (POC-first).
- **Alternatives considered**: No limit (rejected — directly contradicts FR-013); virus/malware
  scanning (deferred — disproportionate for this phase, revisit under Security & Administration
  if needed).

## Duplicate Email Enforcement

- **Decision**: Enforce customer email uniqueness with a database-level unique constraint on
  `customers.email` (nullable — a customer may have a phone only and no email), and translate
  the resulting integrity error into the FR-002/FR-009 user-facing message at the service layer.
- **Rationale**: A DB constraint is the simplest, most reliable way to guarantee uniqueness even
  under concurrent requests, consistent with POC-first (no separate pre-check-then-insert race
  condition to reason about).
- **Alternatives considered**: Application-level check-then-insert only (rejected — race
  condition under concurrent creation attempts; the DB constraint is needed regardless, so the
  pre-check would be redundant plumbing).

## Search/Filter Implementation

- **Decision**: A single `GET /api/customers?q=...` endpoint performs a case-insensitive
  partial match across `name`, `email`, `phone`, and `company` using SQL `ILIKE`.
- **Rationale**: Meets FR-005 with the simplest possible query; no need for a dedicated search
  index or external search service at this phase's scale (tens of concurrent users, per plan.md
  Scale/Scope).
- **Alternatives considered**: Full-text search extension / external search engine (Elastic,
  etc.) — rejected as disproportionate infrastructure for this phase's scale.

## Interaction History Immutability

- **Decision**: `customer_interactions` rows are created via `INSERT` only; no `PATCH`/`DELETE`
  endpoint is exposed for this resource at all — immutability is enforced by simply not building
  a mutation path, not by a database trigger.
- **Rationale**: Satisfies FR-018 with the simplest possible mechanism (POC-first) — omitting
  the capability is simpler and just as effective as adding a guard against it.
- **Alternatives considered**: Database trigger or `ON UPDATE`/`ON DELETE` restriction (rejected
  — unnecessary defense-in-depth for a POC where the API surface itself is the only write path).

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
