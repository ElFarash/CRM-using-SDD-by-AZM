# Contract: Branding API

Base path: `/api/branding`.

## `GET /api/branding`

- **Auth**: **none** — deliberately public/unauthenticated (research.md), so the login
  screen and public customer-facing pages can render branding before any auth exists.
- **Response 200**: `BrandingOut` —
  `{ logo_url: string | null, primary_color_hex: string | null, updated_at: string }`
  - `logo_url` is a fully-formed URL to fetch the logo image (served the same way existing
    customer attachments are served), `null` if no logo is configured.

## `PATCH /api/branding`

- **Permission**: `config:manage` (extends Phase 9's existing "system configuration"
  permission scope — see research.md; no new permission introduced).
- **Request**: `multipart/form-data` (to support an optional logo file alongside the color
  field, consistent with how `customers.py`'s attachment upload endpoint already accepts
  `UploadFile` + form fields):
  - `logo: UploadFile | None` — PNG/JPEG/SVG, max 2MB; omit to leave the current logo
    unchanged
  - `primary_color_hex: str | None` — e.g. `#1D4ED8`; omit to leave unchanged
  - `remove_logo: bool = false` — explicit flag to clear the logo (distinct from omitting
    `logo`, which means "leave as-is")
  - `remove_color: bool = false` — explicit flag to revert to the default color
- **Response 200**: `BrandingOut`
- **Errors**: `422` if `logo` fails type/size validation (FR-014, message specifies which
  check failed — type or size); `403` if the caller lacks `config:manage`.

Every successful `PATCH` is audit-logged via the existing `audit_service.log(session, actor,
"branding_configuration", config.id, "update", changes)`, consistent with every other
admin-facing mutation in this system since Phase 9.
