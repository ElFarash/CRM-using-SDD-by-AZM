# Contract: Customer Attachments API

Base path: `/api/customers/{customer_id}/attachments`. Requires a valid bearer token.

## POST /api/customers/{customer_id}/attachments

Upload a file attachment (FR-012, FR-013). `multipart/form-data` with a single `file` field.

**Response 201**:
```json
{
  "id": "uuid",
  "customer_id": "uuid",
  "original_filename": "string",
  "content_type": "string",
  "size_bytes": "integer",
  "uploader": { "id": "uuid", "full_name": "string" },
  "created_at": "timestamp"
}
```

**Response 422** (empty file, disallowed type, or over the size limit — FR-013):
```json
{ "detail": "File is empty, too large, or not an allowed type." }
```

## GET /api/customers/{customer_id}/attachments

List attachments (FR-015).

**Response 200**:
```json
{ "items": [ /* attachment objects, shape as above */ ] }
```
`items` is `[]` when none exist — frontend shows an explicit empty state (FR-015).

## GET /api/customers/{customer_id}/attachments/{attachment_id}/download

Retrieve the original file bytes (FR-014).

**Response 200**: binary file stream with `Content-Disposition: attachment` and the original
filename/content type.

**Response 404**: `{ "detail": "Attachment not found." }`

## Out of scope for this phase

No update/delete endpoints for attachments.
