# Feature Specification: Phase 6 — Knowledge Base

**Feature Branch**: `007-knowledge-base`

**Created**: 2026-08-25

**Status**: Draft

**Input**: User description: "Phase 6: Knowledge Base"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Author and Manage Knowledge Base Articles (Priority: P1)

An agent or administrator writes a knowledge base article — a title, body text, a category, and
some tags — so that answers to common questions exist as a reusable, findable resource instead
of being retyped every time. They can also come back later to edit an article or view the full
list of existing articles.

**Why this priority**: This is the foundational capability — "agents ... can find answers"
requires answers to exist first. Every other capability in this phase (search, linking to
tickets) operates on articles that this story creates.

**Independent Test**: Can be fully tested by creating an article with a title, body, category,
and tags, confirming it appears in the article list, opening it to view the full content, and
editing it to confirm changes are saved.

**Acceptance Scenarios**:

1. **Given** an agent is signed in, **When** they create an article with a title, body,
   category, and one or more tags, **Then** the article is saved and appears in the article
   list.
2. **Given** an agent omits the title or body, **When** they attempt to save, **Then** the
   system rejects the submission and explains what's missing.
3. **Given** an existing article, **When** an agent opens it, **Then** they see its full title,
   body, category, and tags.
4. **Given** an existing article, **When** an agent edits its content and saves, **Then** the
   updated content is reflected the next time anyone views that article.
5. **Given** no articles exist yet, **When** an agent views the article list, **Then** they see
   a clear "no articles yet" state rather than an error or blank screen.

---

### User Story 2 - Search the Knowledge Base (Priority: P2)

An agent searches the knowledge base by keyword and sees matching articles ranked by relevance,
so they can quickly find an existing answer instead of writing one from scratch or hunting
through the full article list by hand.

**Why this priority**: Search is what makes a growing article library actually useful day to
day, but it depends on articles existing from User Story 1 — the library is still browsable
(just less efficiently) without it.

**Independent Test**: Can be fully tested by creating a few articles with distinct keywords in
their titles/bodies, searching for one of those keywords, and confirming the matching article(s)
appear while non-matching ones don't.

**Acceptance Scenarios**:

1. **Given** articles exist with varying titles and body content, **When** an agent searches by
   a keyword that appears in one article, **Then** that article appears in the results.
2. **Given** a keyword matches multiple articles, **When** an agent searches, **Then** the more
   relevant matches (e.g., keyword in the title) are presented ahead of weaker matches.
3. **Given** a search matches no articles, **When** an agent views the results, **Then** they see
   a clear "no matching articles" state rather than an error.
4. **Given** an agent wants to narrow results further, **When** they filter by category,
   **Then** only articles in that category are shown, combined with any active keyword search.

---

### User Story 3 - Link an Article to a Ticket as a Suggested Resource (Priority: P3)

While working a ticket, an agent links one or more relevant knowledge base articles to it as
suggested resources, so the connection between "this kind of issue" and "this answer" is
recorded and visible to anyone who looks at the ticket later.

**Why this priority**: This connects the knowledge base to the ticket workflow, but both sides
(articles from User Story 1, tickets from Ticket Management) already function independently
without it — this is the smallest, most additive piece of this phase.

**Independent Test**: Can be fully tested by opening a ticket, linking an existing article to
it, confirming the article appears in the ticket's suggested-resources list, and unlinking it to
confirm it's removed.

**Acceptance Scenarios**:

1. **Given** an agent is viewing a ticket, **When** they search for and link an existing
   article to it, **Then** that article appears in the ticket's suggested-resources list.
2. **Given** a ticket has linked articles, **When** an agent opens one from the ticket, **Then**
   they see that article's full content.
3. **Given** an agent no longer thinks a linked article is relevant, **When** they unlink it,
   **Then** it no longer appears in that ticket's suggested-resources list.
4. **Given** a ticket has no linked articles yet, **When** an agent views that section, **Then**
   they see a clear empty state rather than an error.

---

### Edge Cases

- What happens when an agent searches with a term that contains only common/stop words or is
  empty? The system must treat it as a search with no meaningful terms and behave the same as
  "no matching articles" rather than returning everything or erroring.
- How does the system handle an article that is edited while an agent has it linked to a ticket?
  The ticket's suggested-resources list must always reflect the article's current content, since
  it's a live link, not a copy.
- What happens if the same article is linked to the same ticket twice? The system must not create
  duplicate suggested-resource entries.
- How does the system handle very short tags or a very large number of tags on one article? Tags
  are accepted as free text without an artificial limit in this phase, since no cap was
  specified as a requirement.
- What happens when an agent tries to link an article to a ticket that doesn't exist, or a
  nonexistent article to a ticket? The system must reject the request with a clear explanation
  rather than creating a broken link.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow an agent to create a knowledge base article with a title, body,
  a category, and one or more tags.
- **FR-002**: System MUST reject article creation when the title or body is missing, with a
  clear explanation.
- **FR-003**: System MUST allow an agent to view a list of all knowledge base articles.
- **FR-004**: System MUST show a clear "no articles yet" state when none exist.
- **FR-005**: System MUST allow an agent to view the full content of a single article.
- **FR-006**: System MUST allow an agent to edit an existing article's title, body, category, or
  tags, with changes visible on subsequent views.
- **FR-007**: System MUST allow an agent to search articles by keyword, matching against title
  and body content.
- **FR-008**: System MUST rank search results so that stronger matches (e.g., keyword appearing
  in the title) are presented ahead of weaker matches.
- **FR-009**: System MUST show a clear "no matching articles" state when a search matches
  nothing.
- **FR-010**: System MUST allow an agent to filter the article list or search results by
  category.
- **FR-011**: System MUST allow an agent to link an existing article to a ticket as a suggested
  resource.
- **FR-012**: System MUST NOT create a duplicate suggested-resource link when the same article is
  linked to the same ticket more than once.
- **FR-013**: System MUST allow an agent to view a ticket's linked articles and open any of them
  to see full content.
- **FR-014**: System MUST allow an agent to remove (unlink) a previously linked article from a
  ticket.
- **FR-015**: System MUST show a clear empty state when a ticket has no linked articles yet.
- **FR-016**: System MUST reject linking when either the referenced ticket or the referenced
  article does not exist, with a clear explanation.

### Key Entities

- **Article**: A knowledge base entry. Key attributes: title, body (rich text), category
  reference, tags (free-text labels), authoring agent, created/updated timestamps.
- **Article Category**: A classification for articles (e.g., "Getting Started", "Billing FAQ").
  Key attributes: name, unique identifier/code.
- **Ticket Suggested Resource**: A link between a Ticket and an Article. Key attributes:
  reference to the Ticket, reference to the Article, the agent who linked it, timestamp linked.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An agent can create an article and see it appear in the article list in under 1
  minute.
- **SC-002**: An agent can locate a relevant existing article via search in under 15 seconds,
  for a keyword that appears in that article.
- **SC-003**: 100% of searches with no matching content show a clear empty state rather than an
  error.
- **SC-004**: An agent can link an article to a ticket and see it reflected in that ticket's
  suggested resources within 2 seconds of linking.
- **SC-005**: 100% of attempts to link the same article to the same ticket twice result in a
  single link, not a duplicate.
- **SC-006**: 100% of edits to an article are visible on the very next view of that article,
  including from any ticket it's linked to.

## Assumptions

- Article categories are a dedicated, KB-specific list (a new `Article Category` entity), not a
  reuse of Ticket Management's `TicketCategory` — knowledge base topics (e.g., "Getting
  Started," "Billing FAQ") naturally diverge from ticket-routing categories over time, and
  keeping them separate avoids coupling the two taxonomies together.
- Tags are stored as simple free-text labels on the article (no separate tag-management screen,
  no tag reuse/autocomplete enforcement) — consistent with this phase's plan explicitly avoiding
  new complexity ("no external search engine yet").
- Search uses PostgreSQL's built-in full-text search capability against title and body, per the
  project plan — no external search service is introduced this phase.
- Article-to-ticket linking is manual only in this phase; automatic suggestion of relevant
  articles is explicitly deferred to the AI Features phase, per the project plan.
- Article body content is treated as rich text for storage/display purposes, but this
  specification does not mandate a specific formatting toolset — only that authored content
  displays as written when viewed later.
- Any authenticated agent may author, edit, search, and link any article in this phase — no
  per-author edit restriction or approval workflow is enforced yet, consistent with earlier
  phases' deferral of fine-grained access control to the Security & Administration phase.
- Article deletion is out of scope for this phase — only create, view, list, edit, search, and
  link/unlink are required, matching the phase's stated goal of agents being able to author and
  find answers, not manage an article lifecycle with retirement/archival.
