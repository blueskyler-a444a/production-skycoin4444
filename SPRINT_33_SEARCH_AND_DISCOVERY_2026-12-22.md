# SKYCOIN4444 — Sprint 33: Search and discovery

Date: 2026-12-22

## Delivered
- Added `db.searchCourses` that searches published Sky School courses by title, description, or category.
- Wired `search.courses` public procedure.
- Existing user, community, post, and listing search remain intact.
- Added static regression tests in `scripts/search-discovery.test.mjs`.

## Verification
- `node --test scripts/search-discovery.test.mjs`: passed.

## Limitations
- Course search uses simple LIKE matching; full-text or ranking is a follow-up.
- No live database test was run.
- Project search currently relies on the events table title prefix from Sprint 32.

## Next
Sprint 34 focuses on mobile experience and accessibility.
