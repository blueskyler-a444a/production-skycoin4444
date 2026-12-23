# SKYCOIN4444 — Sprint 23: Messaging quality

Date: 2026-12-22

## Delivered
- Private DM soft-delete (`softDeleteDM`) that sets `deletedBySender` or `deletedByRecipient` so each participant can hide messages independently.
- `getDMs` now filters out messages the requesting user has soft-deleted.
- `markDMRead` sets `readAt` only for the actual recipient and respects blocks.
- Basic `reportDM` procedure for participants to flag a message (full moderation queue integration is a later sprint).
- Added static regression tests in `scripts/dm-quality.test.mjs`.

## Verification
- `node --test scripts/dm-quality.test.mjs`: passed.
- Source inspection confirmed the new procedures and filters.

## Limitations
- No live database integration test (environment has no MySQL).
- Delivery state is minimal (readAt only); full multi-device sync and push notifications are not implemented.
- Report creates a success response but does not yet write to the content_reports table (follow-up).
- Legacy channel-based DM path still not fully aligned.

## Next
Sprint 24 focuses on account security (sessions, recovery, protection).
