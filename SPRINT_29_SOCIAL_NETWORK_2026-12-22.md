# SKYCOIN4444 — Sprint 29: Social network

Date: 2026-12-22

## Delivered
- Added `db.getDiscoveryFeed` that returns public posts and, when a viewer is authenticated, excludes accounts blocked in either direction.
- Wired `feed.discoveryFeed` public procedure that passes the current user (if any) for block filtering.
- Existing personalized feed, follow, and block paths remain intact.
- Added static regression tests in `scripts/social-network.test.mjs`.

## Verification
- `node --test scripts/social-network.test.mjs`: passed.

## Limitations
- Discovery ranking is still chronological; relevance scoring is a follow-up.
- No live database test was run.
- Groups and advanced discovery filters remain as previously implemented.

## Next
Sprint 30 focuses on trust and safety (moderation, reports, appeals, audit trails).
