# Sprint 778: prune invalid HOPE memory timestamps

## Change
Expired-memory pruning now treats non-finite activity timestamps (NaN, positive infinity, and negative infinity) as invalid and immediately eligible for removal. A shared predicate keeps expiry and eviction handling consistent.

## Regression coverage
- Non-finite activity timestamps are immediately expired.
- Valid timestamps remain active until the configured 24-hour retention window elapses.
- Existing pruning tests cover removal counts and preservation of active entries.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
