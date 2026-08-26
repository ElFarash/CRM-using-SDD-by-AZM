# Contract: Portal Authentication API

Base path: `/api/portal/auth`. `POST /signup` and `POST /login` are unauthenticated; all other
portal endpoints (this file's `/me`, and every endpoint in `portal-tickets.md`/`portal-kb.md`)
require a valid portal bearer token (`Authorization: Bearer <token>` where the JWT's `typ`
claim is `"customer"`).

## POST /api/portal/auth/signup

Create a portal account (FR-001, FR-003, FR-004).

**Request body**:
```json
{
  "email": "string (required, valid email)",
  "password": "string (required, min 8 chars)",
  "name": "string (required)"
}
```

**Behavior**:
- If no `Customer` row exists with this email, create one and attach the portal fields.
- If a `Customer` row exists with this email and `portal_password_hash IS NULL` (e.g. created
  earlier via a support channel), attach the portal fields to that existing row (FR-003).
- If a `Customer` row exists with this email and `portal_password_hash IS NOT NULL`, reject.

**Response 201**: `TokenResponse` (see below) — signup signs the customer in immediately.

**Response 409**: `{ "detail": "An account with this email already exists." }`

**Response 422**: missing/invalid email, password too short, missing name.

## POST /api/portal/auth/login

Sign in to an existing portal account (FR-002).

**Request body**:
```json
{ "email": "string (required)", "password": "string (required)" }
```

**Response 200**: `TokenResponse`.

**Response 401**: `{ "detail": "Invalid email or password." }` — returned identically whether
the email doesn't exist, has no portal account, or the password is wrong (no user enumeration).

## POST /api/portal/auth/logout

Ends the portal session (FR-015). Stateless JWT, so this is a client-side token discard;
endpoint exists for parity with the staff API and any future server-side revocation. Requires
auth.

**Response 204**: no body.

## GET /api/portal/auth/me

Returns the signed-in customer's own profile.

**Response 200**: `PortalCustomerOut` (see below).

## TokenResponse shape

```json
{
  "access_token": "string",
  "token_type": "bearer",
  "expires_in": 1800,
  "customer": { "id": "uuid", "email": "string", "name": "string" }
}
```

## PortalCustomerOut shape

```json
{ "id": "uuid", "email": "string", "name": "string" }
```
