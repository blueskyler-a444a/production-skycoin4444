# Sprint 777: evict invalid HOPE memory activity timestamps first

## Change
The bounded memory eviction selector now treats non-finite activity timestamps as invalid and prioritizes those entries for removal before valid timestamps. This prevents corrupted in-memory metadata from blocking deterministic capacity eviction.

## Regression coverage
- Invalid timestamps are selected before active and older-but-valid timestamps.
- Multiple invalid entries preserve deterministic first-entry selection.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.