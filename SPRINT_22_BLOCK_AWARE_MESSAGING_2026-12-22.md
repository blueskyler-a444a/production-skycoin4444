# SKYCOIN4444 — Sprint 22: Complete block-aware messaging

Date: 2026-12-22

## Delivered

- Private direct-message endpoints (`social44.sendDM` and `social44.getDMs`) now reject or return empty when either participant has blocked the other, using the existing `areUsersBlocked` helper.
- Added `social44.getConversations` that returns conversation partners sorted by last message time, excluding any pair with a block relationship in either direction.
- Updated the legacy `dm.startConversation` endpoint to reject blocked recipients before attempting channel creation.
- Documented that the channel-based DM path remains incomplete for true 1:1 private messaging; private DMs should use the `direct_messages` table paths.
- Added four static regression tests in `scripts/dm-block-awareness.test.mjs` covering the enforcement points.

## Verification

- `node --test scripts/dm-block-awareness.test.mjs`: 4/4 passed.
- Source inspection confirmed block checks are present in the mutation/query paths.
- No live database integration test was executed (no DATABASE_URL or running MySQL in this environment).

## Limitations

- The legacy channel-based `dmService` still does not reliably identify the counterpart participant for every message, so full block enforcement on that path is deferred; clients should migrate to the private DM procedures.
- Conversation list currently returns partner IDs and timestamps only; enriching with user profiles and last-message previews is a follow-up.
- No client UI changes were made in this sprint; the new procedures are available for the frontend to consume.
- Full typecheck, production build, and E2E tests were not run because project dependencies are not installed in this environment.

## Next

Sprint 23 should focus on messaging quality (delivery states, reporting, deletion, privacy-conscious notifications) on top of the now-block-aware private DM foundation.
