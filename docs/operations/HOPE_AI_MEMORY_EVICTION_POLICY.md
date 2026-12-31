# Sprint 775: deterministic HOPE memory eviction policy

## Change
Extract the bounded-store least-recently-active selection into a deterministic helper and use it when the process-local map reaches its 10,000-user capacity after expired entries are pruned. Ties preserve the first encountered entry, making behavior deterministic for a stable map iteration order.

## Regression coverage
- Select the oldest activity timestamp.
- Return no candidate for an empty store.
- Preserve first-entry behavior for equal timestamps.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.