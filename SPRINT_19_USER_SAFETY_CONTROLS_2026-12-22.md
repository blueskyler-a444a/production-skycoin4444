# SKYCOIN4444 — Sprint 19: User-facing safety controls

## Scope delivered
- Added a Block action to each other member's post in Social Feed V2, with a confirmation prompt.
- Added a Blocked accounts panel for signed-in users, including an unblock action and loading/error/empty states.
- Connected the controls to the existing authenticated `user.block`, `user.unblock`, and `user.blockedUsers` procedures.
- Invalidates the personalized feed and blocked-account query after changes so the interface reflects the persisted relationship.
- Added a focused regression test for the client controls and query invalidation.

## Safety and correctness notes
- Blocking continues to use the existing `user_blocks` table and server-side filtering from Sprint 18; this sprint does not add a parallel storage mechanism.
- The UI does not claim to block accounts from every legacy social surface. Direct messages, follows, notifications, and other legacy feed routes still need separate enforcement and testing.
- This sprint does not implement moderator appeals or reversible content restoration. Sprint 17's removal operation overwrote post text/media, so those records cannot be reconstructed from the current moderation log alone.

## Verification
- Run `node --test scripts/social-blocking.test.mjs` and the full `npm run release:gate:test` suite.
- TypeScript build, browser E2E, and live database verification remain environment-dependent; no staging credentials are bundled with this source package.
