# Contract: Authentication API

Base path: `/api/auth`

## POST /api/auth/login

Sign in with credentials and receive a JWT access token.

**Request body**:
```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Response 200**:
```json
{
  "access_token": "string (JWT)",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "uuid",
    "email": "string",
    "full_name": "string",
    "preferred_language": "en | ar"
  }
}
```

**Response 401** (invalid credentials, or account inactive — FR-002, Edge Case):
```json
{
  "detail": "Invalid email or password."
}
```
Note: the same generic message and status MUST be returned whether the email is unknown, the
password is wrong, or the account is deactivated — no variant may reveal which case occurred.

## POST /api/auth/logout

Ends the current session (FR-004). Requires a valid bearer token.

**Response 204**: no content.

## GET /api/auth/me

Returns the currently authenticated user, used by the frontend to confirm session validity and
render the landing area (FR-012). Requires a valid bearer token.

**Response 200**:
```json
{
  "id": "uuid",
  "email": "string",
  "full_name": "string",
  "preferred_language": "en | ar"
}
```

**Response 401** (missing/expired/invalid token — FR-003):
```json
{
  "detail": "Not authenticated."
}
```

## PATCH /api/auth/me/language

Updates the signed-in user's preferred language (FR-007). Requires a valid bearer token.

**Request body**:
```json
{
  "preferred_language": "en | ar"
}
```

**Response 200**: same shape as `GET /api/auth/me`.
