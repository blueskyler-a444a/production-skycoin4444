# Sprint 772: testable HOPE message counter saturation

## Change
Extract the lifetime message-count increment into a small deterministic helper. Valid counters increment monotonically and saturate at `Number.MAX_SAFE_INTEGER`; corrupted, negative, fractional, or non-finite state resets safely to one on the next recorded turn.

## Regression coverage
- Normal increments and the exact safe-integer ceiling.
- Already-saturated counters remain saturated.
- Invalid counter values recover to a safe initial count.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.