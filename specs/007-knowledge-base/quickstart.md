# Phase 6 Quickstart: Knowledge Base

Validates the end-to-end happy path from spec.md, on top of the already-running Phase 0–5
system, via `docker compose up` (Constitution VIII).

## Prerequisites

- Phases 0–5 are deployed and working.
- After pulling this feature's code, rebuild and restart so the new migration is picked up:

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Expected: `article_categories`, `articles` (with a `search_vector` GIN index),
`ticket_suggested_resources` tables exist.

## Scenario 1 — Author and Manage Articles (User Story 1 / SC-001, SC-006)

1. Sign in, add an Article Category (e.g., "Billing FAQ") if none exist.
2. Create an article with a title, body, that category, and a couple of tags.
   - **Expected**: appears in the article list within ~1 minute of starting (SC-001).
3. Open the article, confirm the full title/body/category/tags display.
4. Edit the article's body, save.
   - **Expected**: the change is visible immediately on the next view (SC-006).
5. Attempt to create an article with no title.
   - **Expected**: rejected with a clear explanation (FR-002), no article created.
6. View the article list with no articles at all (fresh environment).
   - **Expected**: a clear "no articles yet" empty state (FR-004).

## Scenario 2 — Search the Knowledge Base (User Story 2 / SC-002, SC-003)

1. Create two articles: one with a distinctive keyword in its title, one with the same keyword
   only in the body, and one unrelated article.
2. Search for that keyword.
   - **Expected**: both matching articles appear, the title-match ranked ahead of the body-match
     (FR-008); found within ~15 seconds (SC-002).
3. Search for a term that matches nothing.
   - **Expected**: a clear "no matching articles" state, not an error (SC-003).
4. Search with only stop words or a blank query.
   - **Expected**: treated as no matches, not "show everything" (Edge Cases).
5. Filter the list by category, with and without an active search term.
   - **Expected**: only articles in that category are shown.

## Scenario 3 — Link an Article to a Ticket (User Story 3 / SC-004, SC-005)

1. Open an existing ticket (from Ticket Management), with no linked articles yet.
   - **Expected**: an explicit empty state in the suggested-resources section (FR-015).
2. Link the article created in Scenario 1 to it.
   - **Expected**: appears in the ticket's suggested resources within ~2 seconds (SC-004);
     opening it shows the full article content (FR-013).
3. Attempt to link the same article to the same ticket again.
   - **Expected**: rejected/no-op, exactly one link exists afterward (SC-005, FR-012).
4. Unlink the article.
   - **Expected**: no longer appears in the ticket's suggested resources (FR-014).

## Cleanup

```bash
docker compose down
```
