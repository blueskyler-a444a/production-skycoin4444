# Sprint 768: explicit HOPE conversation memory expiry pruning

## Change
Expose a bounded full-store pruning operation that removes entries whose last activity is older than the configured 24-hour retention window and returns the number removed. Capacity handling now reuses the same operation rather than maintaining a second pruning implementation.

## Regression coverage
- Expired entries are removed and counted.
- Active entries remain available.
- Presence checks report pruned entries as absent.

## Limitations
Pruning is explicit and is invoked during capacity admission; this change does not introduce a background scheduler. The store remains process-local and capped at 10,000 entries.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.