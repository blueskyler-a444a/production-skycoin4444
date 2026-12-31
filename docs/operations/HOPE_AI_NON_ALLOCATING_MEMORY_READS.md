# Sprint 773: non-allocating HOPE memory reads

## Change
`getConversationMemory` is now a read-only lookup. Missing users receive an ephemeral empty snapshot instead of consuming a slot in the process-local memory map. Expired entries are removed and represented as empty snapshots. Active entries are copied without changing activity timestamps.

## Regression coverage
- A missing-user read does not create a stored entry.
- An expired-user read removes the stale entry and returns an empty snapshot.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.