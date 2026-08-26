# Phase 0 Research: Foundation

The technology stack itself is fixed by the project constitution (Principle I), so no
NEEDS CLARIFICATION items remain for stack selection. This document resolves the remaining
implementation-detail decisions needed before design.

## Password Hashing

- **Decision**: `passlib[bcrypt]` for password hashing/verification.
- **Rationale**: Mature, widely-used with FastAPI/SQLAlchemy stacks; bcrypt is a
  well-understood, safe default with no external service dependency, satisfying Constitution
  VII (passwords MUST be hashed).
- **Alternatives considered**: `argon2-cffi` (stronger but adds a native-build dependency with
  no POC-stage benefit); storing with a custom hash (rejected — reinventing a security primitive
  violates POC-first by adding unnecessary custom code, not by simplifying it).

## JWT Issuance & Expiry

- **Decision**: `python-jose` for signing/verifying JWTs; HS256 signing with a secret loaded
  from `.env`; access token expiry of 30 minutes; no refresh-token flow in this phase (user
  simply signs in again after expiry).
- **Rationale**: Satisfies Constitution VII (JWT expiry enforced) and FR-003 (bounded session)
  with the simplest mechanism; refresh tokens add meaningful complexity (rotation, revocation)
  not justified until a later phase needs long-lived sessions (POC-first, Principle II).
- **Alternatives considered**: RS256 asymmetric signing (adds key-management overhead with no
  current multi-service consumer of the token); refresh-token rotation (deferred — no current
  requirement for silent renewal).

## Frontend Token Storage

- **Decision**: Store the JWT in memory (React Query/auth context) plus `localStorage` for
  persistence across page reloads within the token's validity window.
- **Rationale**: Simplest approach that satisfies FR-003/FR-004 (session ends on expiry or
  explicit sign-out) without introducing a cookie/session-proxy layer this phase doesn't need.
- **Alternatives considered**: HttpOnly cookies (more XSS-resistant, but requires backend
  cookie-setting/CSRF handling not otherwise needed yet — deferred as a hardening item, not
  baked into the POC per Principle II).

## i18n / RTL Mechanism

- **Decision**: `react-i18next` with language resource files under `frontend/src/locales/{en,ar}`;
  document `dir` attribute (`ltr`/`rtl`) driven by the active language and set on the root HTML
  element; Tailwind's built-in RTL-aware utilities (logical properties / `dir` variants) used for
  layout mirroring.
- **Rationale**: This is the stack mandated by Constitution I; using Tailwind's native
  direction-aware utilities avoids hand-rolled mirrored CSS.
- **Alternatives considered**: A dedicated RTL CSS-in-JS layer (rejected — redundant given
  Tailwind is already fixed by the constitution).

## Language Preference Persistence

- **Decision**: Store the user's preferred language as a field on the `User` record
  (server-persisted) and also cache it client-side (`localStorage`) so it applies before the
  first authenticated API call resolves.
- **Rationale**: Satisfies FR-007 (preference persists across sign-ins) without requiring a
  separate preferences subsystem.
- **Alternatives considered**: Browser-only persistence via `localStorage` alone (rejected —
  would not follow the user across devices/browsers, and the User table is already being
  created in this phase, so the added column is effectively free).

## Migration Bootstrapping

- **Decision**: Initialize Alembic against the async SQLAlchemy engine at backend project setup;
  first migration creates `users`, `departments`, `branches` tables together.
- **Rationale**: Constitution VI requires every schema change go through Alembic from the first
  table onward — there is no "pre-Alembic" bootstrap phase.
- **Alternatives considered**: `Base.metadata.create_all()` for initial bootstrap (rejected —
  explicitly prohibited by Constitution VI's "no manual schema edits" / Alembic-only rule).

## Seed Administrator Account

- **Decision**: A one-time startup seed step (idempotent check-then-insert on backend startup,
  or a documented one-off script run via `docker compose exec`) creates a single default admin
  user if none exists, with credentials sourced from `.env` (not hardcoded).
- **Rationale**: Satisfies FR-013 (an account must exist to bootstrap access) while keeping
  Constitution VII's no-hardcoded-secrets rule intact.
- **Alternatives considered**: Manual `INSERT` via psql (rejected — breaks reproducibility of
  `docker compose up` as the single source of truth for a running system, Constitution VIII).

## Outcome

All open implementation questions are resolved. No `NEEDS CLARIFICATION` markers remain in the
Technical Context.
