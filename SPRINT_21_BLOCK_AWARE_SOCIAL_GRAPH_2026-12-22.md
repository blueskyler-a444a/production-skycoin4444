# SKYCOIN4444 — Sprint 21: Block-aware social graph

Date: 2026-12-22

## Delivered

- Blocking now removes existing follows in both directions and reconciles follower/following counters.
- Repeated block calls also repair stale follow relationships left by earlier block records.
- Follow creation and follow-state checks reject either-direction blocks.
- Follower and following lists filter blocked relationships server-side.
- Reposts and quote-posts reject content from accounts blocked in either direction.
- Comment retrieval filters the parent post and blocked comment authors for authenticated viewers.
- Notification retrieval filters activity with a blocked actor while retaining actor-less system notifications.
- Added six focused static regression checks and wired them into `release:gate:test`.

## Verification

- Full release-gate test command: 84/84 passed.
- TypeScript transpile syntax diagnostics: run for `server/db.ts` and `server/routers.ts`.
- `package.json` parses as JSON.
- ZIP integrity checked after packaging.

## Limitations

- These are regression/static checks, not live database integration tests.
- Community-channel messaging and direct-message delivery still need their own participant/block enforcement review; this sprint does not claim to solve those paths.
- Existing notification records are filtered at read time; no historical notification deletion is performed.
- Full typecheck, production build, browser E2E, and live MySQL staging tests were not run because project dependencies and staging credentials are unavailable in this environment.
