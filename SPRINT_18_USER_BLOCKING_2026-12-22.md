# SKYCOIN4444 — Sprint 18: User blocking foundation

## Delivered
- Replaced the old `user.block` moderation-mute placeholder with persistent writes to the existing `user_blocks` table.
- Added authenticated `user.unblock` and `user.blockedUsers` procedures.
- Blocking rejects self-blocks and unknown target accounts; repeated block requests are idempotent.
- Added a block-aware authenticated feed query that excludes accounts blocked by the viewer and accounts that have blocked the viewer.
- Wired Social Feed V2 to use the personalized endpoint for signed-in users; signed-out users retain the public feed.
- Prevented opening another user's post feed and prevented likes/comments on a blocked counterpart's post through the relevant database helpers.
- Added regression coverage for persistence, caller scoping, reciprocal feed exclusion, and interaction guards.

## Important scope notes
- The legacy public feed remains public and cannot personalize blocking for anonymous viewers. Authenticated Social Feed V2 now uses the personalized endpoint. Other legacy feed surfaces still need migration to this endpoint.
- This sprint exposes block/unblock/list APIs but does not yet add a dedicated block-management screen or a profile-page Block button.
- Comment-list reads, repost/quote creation, follows, messaging, and notifications are not comprehensively filtered by block relationships yet.
- Existing `user_blocks` schema and migration were reused; no schema migration was added.
- Sprint 17 moderation removal overwrote post text/media. Those previously removed posts cannot be restored from the current database state; reversible snapshots are a separate follow-up.
- No staging database credentials were available, so no live MySQL behavior or migration was exercised.

## Verification
See the sprint completion report and regression test output. Static source-contract tests do not substitute for database integration tests.
