# Sprint 779: expire future-dated HOPE memory timestamps

## Change
HOPE in-process conversation memory treats an activity timestamp later than the current clock as invalid and immediately eligible for expiry. This prevents corrupted or clock-skewed future timestamps from extending retention indefinitely.

## Regression coverage
- Future-dated activity timestamps expire immediately.
- A timestamp equal to the current time remains valid.
- Existing coverage retains non-finite timestamp and 24-hour TTL boundary behavior.

## Scope
This is an in-process memory-retention safeguard. It does not add durable storage or modify production data.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
