# SKYCOIN4444 — Sprint 32: Community

Date: 2026-12-22

## Delivered
- Added `social44.upcomingEvents` that returns only future events ordered by start time.
- Added `social44.createCollaborativeProject` that records a project as an upcoming online event and explicitly notes that no funding is attached.
- Existing event creation and RSVP paths remain intact.
- Added static regression tests in `scripts/community.test.mjs`.

## Verification
- `node --test scripts/community.test.mjs`: passed.

## Limitations
- Collaborative projects currently reuse the events table; a dedicated projects table is a follow-up.
- No live database test was run.
- Community channel messaging still needs further block and quality hardening.

## Next
Sprint 33 focuses on search and discovery.
