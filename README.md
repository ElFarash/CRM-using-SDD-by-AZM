# Customer Support CRM

Phase 0 (Foundation): sign-in, bilingual/RTL shell, and a read-only Departments/Branches
overview. See `specs/001-phase-0-foundation/` for the spec, plan, and tasks.

Phase 1 (Customer Management): create, search, view, and edit customer profiles, attach timestamped notes, upload file attachments, and record append-only interaction history entries. See `specs/002-customer-management/` for spec, plan, quickstart, and tasks.

Phase 2 (Ticket Management): create, search, and view tickets linked to a customer; assign/
reassign to an active agent; move tickets through a fixed status workflow with an independent
escalation flag; view an append-only history timeline; manage ticket categories and priorities.
See `specs/003-ticket-management/` for spec, plan, quickstart, and tasks.

Phase 3 (Agent Dashboard): a "My Tickets" dashboard with status/priority counts, a customer info
panel embedded in the ticket detail view, personal tasks with due dates, internal-only ticket
comments for team collaboration, and personal quick-reply templates. See
`specs/004-agent-dashboard/` for spec, plan, quickstart, and tasks.

Phase 4 (Communication Channels): tickets can be created and replied to from outside the CRM.
Real email (IMAP inbound poll + SMTP outbound, with thread matching and dedup), a public
unauthenticated web form at `/support`, and stubbed WhatsApp/SMS/Live Chat webhook adapters
(inbound works like a real channel; outbound is logged only) all funnel through one unified
ticket communication thread. Configure `IMAP_*`/`SMTP_*` variables in `.env` to enable real email
against any mailbox — no `docker-compose.yml` changes are needed either way. See
`specs/005-communication-channels/` for spec, plan, quickstart, and tasks.

Phase 5 (SLA & Automation): every ticket gets response/resolution due times from an admin-
managed SLA policy table (view at `/sla-policies`); unassigned new tickets are auto-assigned via
per-department round robin; a background check (every 5 minutes) escalates overdue tickets and
notifies the assignee (or all active agents, if unassigned); notifications appear in-app (bell
icon on every authenticated page) and, reusing Phase 4's SMTP send, by email — email failures
never suppress the in-app notification. See `specs/006-sla-automation/` for spec, plan,
quickstart, and tasks.

Phase 6 (Knowledge Base): agents author, browse, and search knowledge base articles (title,
body, category, tags) at `/kb`, ranked via PostgreSQL full-text search (title matches ranked
ahead of body matches, no external search engine); articles can be linked to a ticket as a
suggested resource (duplicate-link protected) from the ticket detail view. See
`specs/007-knowledge-base/` for spec, plan, quickstart, and tasks.

Phase 7 (Customer Portal): customers self-serve at `/portal` — sign up/sign in with their own
email+password account (separate from staff auth, auto-linked to any existing customer record
with the same email), submit and track their own tickets with a full reply thread, browse/search
the same knowledge base staff use, and rate a closed ticket 1–5 with an optional comment
(re-closing a reopened ticket makes it eligible for a new rating). See
`specs/008-customer-portal/` for spec, plan, quickstart, and tasks.

Phase 8 (Reports & Management): managers get four on-demand reports — ticket volume (by
status/category/priority), SLA performance (% met vs. breached, avg response/resolution time,
reusing the same breach definition the escalation system already uses), agent performance
(tickets closed, avg handle time, SLA compliance per agent), and CSAT (average + weekly trend)
— plus one consolidated dashboard at `/reports/dashboard` combining all four with a shared
time-period selector and Recharts visualizations. No new schema; all figures are computed on
demand from existing ticket/event/CSAT data. See `specs/009-reports-management/` for spec,
plan, quickstart, and tasks.


## Running the system

1. Copy `.env.example` to `.env` and fill in real values (a `.env` may already exist in this
   repo with values pre-filled for local development — never commit real secrets).
2. Start everything:

   ```bash
   docker compose up --build
   ```

3. Backend: http://localhost:8002 (see `/health`). Frontend: http://localhost:5732.
4. Sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`.

See `specs/001-phase-0-foundation/quickstart.md` for the full validation walkthrough.

## Stack

FastAPI (async) + SQLAlchemy 2.0 async + Alembic + PostgreSQL on the backend; React + TypeScript
+ Vite + React Query + Tailwind + react-i18next on the frontend. Full stack rules are defined in
`.specify/memory/constitution.md`.
