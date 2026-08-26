# Customer Support CRM — Implementation Plan

## Purpose
This document defines the **phased build order** for the Customer Support CRM. Each phase below will later be broken into its own spec (via spec-kit) before implementation. Every feature is built as a **direct, POC-level implementation first** — simplest thing that works end-to-end — with polish, edge cases, and hardening deferred to later passes. AI Features are intentionally last, once the core system produces enough real data and workflows for AI to act on.

## Tech Stack (locked in for all phases)
- **Backend:** Python, FastAPI (async), SQLAlchemy 2.0 (async ORM), Pydantic v2, Alembic for migrations
- **Database:** PostgreSQL
- **Frontend:** React (Vite + TypeScript), React Query for data fetching, Tailwind for styling
- **Auth:** JWT-based, simple role field on user (expanded into full RBAC in Phase 9)
- **Background jobs:** simple async task runner (e.g. APScheduler or FastAPI `BackgroundTasks` for POC; revisit Celery/RQ only if needed)
- **i18n:** react-i18next, RTL support baked in from the frontend shell (Phase 0)

## Cross-cutting decisions (assumptions, confirmed or defaulted)
- **Database:** PostgreSQL (confirmed).
- **First real channel integration:** Email (confirmed) — inbound via IMAP/webhook, outbound via SMTP or a transactional provider. WhatsApp, SMS, and Live Chat are built as **stubbed adapters** in Phase 4 (same internal interface, mocked/logged send, webhook endpoints ready) so they can be swapped for real providers later without touching core ticket logic.
- **Multi-department / multi-branch:** Baked into the data model from **Phase 0** (Department and Branch as first-class tables, referenced by Users, Customers, and Tickets) since retrofitting tenancy-like fields later touches almost every table and query. The *UI/workflows* for managing departments/branches (org chart, branch-specific settings, branch-level reporting) are still deferred to Phase 11 — only the schema and basic filtering exist early.

---

## Phase 0 — Foundation & Project Skeleton
**Goal:** A running, empty CRM shell both frontend and backend can build on.
- FastAPI async project structure (routers, services, models, schemas layers)
- PostgreSQL connection + Alembic migrations set up
- Core tables: `User`, `Role` (simple enum/string for now), `Department`, `Branch`
- Basic JWT login/logout (single role check, no granular permissions yet)
- React app skeleton (Vite + TS), routing, API client, i18next wired with Arabic/English toggle and RTL layout switch
- Base layout: sidebar/nav, protected routes
- Health check endpoint, basic error handling middleware

**Out of scope:** full RBAC, audit logs, SSO — Phase 9.

---

## Phase 1 — Customer Management
**Goal:** Agents can create and view customers.
- `Customer` model: profile fields, contact details (phone/email/company), linked Department/Branch
- CRUD API + React pages: list, create, edit, detail view
- Notes on a customer (simple text notes, timestamped, author)
- Attachments (basic file upload to local/S3-compatible storage, linked to customer)
- Interaction history as a simple append-only log table (manual entries for now; auto-populated once tickets/channels exist)

---

## Phase 2 — Ticket Management
**Goal:** Core ticketing loop works end-to-end.
- `Ticket` model: title, description, category, priority, status, linked customer, linked agent
- Categories & priorities as simple lookup tables (admin-editable list, not a full config engine yet)
- Create/view/update/list tickets (React pages + API)
- Manual assignment to an agent (dropdown of users)
- Status workflow (Open → In Progress → Resolved → Closed) + manual escalation flag
- Ticket history: every status/assignment/field change logged to a simple `TicketEvent` table, shown as a timeline

---

## Phase 3 — Agent Dashboard
**Goal:** An agent has one screen to work from.
- Dashboard page: "My Tickets" list (filtered by assigned agent), counts by status/priority
- Customer info panel embedded in ticket detail view (pulls Phase 1 data)
- Tasks & reminders: simple `Task` model (title, due date, linked ticket/customer, owner), list + checkbox complete
- Quick replies: canned response templates (CRUD list), insertable into ticket reply box
- Team collaboration: internal-only comments/notes on a ticket (not visible to customer), @mention as plain text (no real notification engine yet — that's Phase 5)

---

## Phase 4 — Communication Channels
**Goal:** Tickets can be created and replied to from outside the CRM.
- Common internal interface: `ChannelMessage` (channel type, direction, ticket_id, raw payload, sent/received timestamp)
- **Email (real):** inbound handler (IMAP poll or provider webhook) creates/updates tickets; outbound reply sends real email; thread matching via subject/message-id
- **WhatsApp, SMS, Live Chat (stubbed adapters):** webhook endpoints exist and accept payloads; messages are stored and shown in the ticket thread; outbound "send" logs the message instead of calling a real provider; each adapter isolated so a real provider (Twilio, WhatsApp Business API, etc.) can be dropped in later
- **Web forms:** a simple public form (React) that POSTs directly to the ticket creation API

---

## Phase 5 — SLA & Automation
**Goal:** Tickets get targets, get routed automatically, and someone gets notified when things slip.
- SLA policy model: response-time and resolution-time targets per priority/category (simple table, no visual rule builder yet)
- Timer fields on ticket (SLA due dates) calculated on creation/priority change
- Automatic assignment: simple round-robin across agents in a department (no skill-based routing yet)
- Escalation rule: scheduled job checks overdue tickets, flags/escalates, reassigns or notifies a supervisor
- Alerts/notifications: in-app notification table + basic email notification for SLA breach and new assignment

---

## Phase 6 — Knowledge Base
**Goal:** Agents and (later) customers can find answers.
- `Article` model: title, body (rich text), category, tags
- CRUD UI for agents/admins to author articles
- Basic search via PostgreSQL full-text search (`tsvector`) — no external search engine yet
- Link an article to a ticket as a "suggested resource" (manual link for now; automatic suggestion is a Phase 12 AI feature)

---

## Phase 7 — Customer Portal
**Goal:** Customers self-serve without emailing an agent.
- Separate lightweight auth for customers (email + magic link or simple password)
- Portal pages: submit a ticket, view my tickets + status, view ticket history/thread, browse/search KB articles
- Feedback/CSAT: simple 1–5 rating + comment submitted on ticket close

---

## Phase 8 — Reports & Management
**Goal:** Managers can see what's happening without querying the DB.
- Ticket reports: volume by status/category/priority/time period (table + basic charts)
- SLA performance: % met vs breached, average response/resolution time
- Agent performance: tickets closed, average handle time, SLA compliance per agent
- CSAT report: average rating, trend over time
- One consolidated management dashboard page combining the above (charts via Recharts)

---

## Phase 9 — Security & Administration
**Goal:** Real access control and traceability.
- Full RBAC: roles as a proper table with permission flags (not just a string on User), permission checks on API routes
- Audit log: who changed what, when, across key entities (tickets, customers, users, KB articles)
- System configuration screens: manage categories, priorities, SLA policies, canned replies, departments/branches (admin UI for things that were seed data/manual DB edits in earlier phases)

---

## Phase 10 — Integrations
**Goal:** The CRM talks to the outside world beyond the channels already built.
- Public API layer with API key auth for external systems to create/read tickets and customers
- ERP integration: simple one-way sync stub (e.g. pull customer/company records from a mock ERP endpoint) — real ERP connector depends on which system is chosen later
- Harden Email/SMS/WhatsApp integrations from stubs (Phase 4) into real provider connections if not already done
- Generic outbound webhook framework: fire events (ticket created/closed/escalated) to external URLs

---

## Phase 11 — Platform Polish
**Goal:** The product feels finished and deployable to real, varied users.
- Full Arabic/English coverage across every screen built so far (not just shell-level from Phase 0), RTL QA pass
- Mobile-responsive pass across agent, admin, and customer portal UI
- Multi-department / multi-branch workflows: org management UI, branch-scoped views/filters/reports (schema already existed since Phase 0)
- Custom branding: per-tenant/branch logo, color theme, email template branding

---

## Phase 12 — AI Features (last, by design)
**Goal:** Layer AI assistance on top of a working, data-rich system.

**AI stack (POC-level, direct integration — no framework like LangChain unless a later need justifies it):**
- **LLM:** OpenAI, called directly via the OpenAI Python SDK (async client). API key read from `.env` (`OPENAI_API_KEY`), never hardcoded or logged.
- **Embeddings:** `nomic-embed-text:latest` served locally via Ollama, called via a plain HTTP request to the Ollama embeddings endpoint.
- **Vector store:** ChromaDB, run as a local/embedded instance for the POC (persistent client on disk); one collection for KB articles, one for ticket history, to start.
- **Indexing:** a simple script/background task embeds KB articles (Phase 6) and closed ticket threads into Chroma on create/update — no incremental-sync complexity yet, a full re-index on demand is acceptable for the POC.

**Features:**
- Ticket summaries: on-demand summary of a long ticket thread (OpenAI call over the thread text, no retrieval needed)
- Suggested replies: retrieve top-k similar KB articles/past tickets from Chroma, pass as context to OpenAI to draft a reply
- Automatic categorization: OpenAI call (ticket text in, category/priority out) — structured output, no retrieval needed
- Suggested solutions: retrieve top-k KB articles from Chroma by embedding similarity to the ticket text (upgrades the manual link from Phase 6)
- AI chatbot: customer-portal-facing bot — retrieves relevant KB chunks from Chroma, answers via OpenAI with that context, and falls back to creating a ticket when confidence is low or it can't help

---

## Notes on sequencing
- Phases are designed to be buildable roughly in order, but Phases 3–4 and 5–6 could be reordered without breaking dependencies if priorities shift.
- Each phase should get its own spec-kit spec before implementation begins; this PLAN.md is the scope reference, not the spec itself.
- "POC-level" per feature means: happy-path only, minimal validation, no elaborate configurability — enough to demo and to build the next phase on top of, with hardening as an explicit later pass rather than baked into every phase.