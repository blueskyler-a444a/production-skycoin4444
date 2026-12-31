# Sprint 767: explicit HOPE conversation memory controls

## Change
Add `hasConversationMemory(userId)` to check for a live process-local memory entry without creating or refreshing it. Expired entries are removed and reported absent. `clearConversationMemory(userId)` now returns whether an entry was actually deleted; existing callers may continue to ignore the return value.

## Regression coverage
- Presence checks do not create missing entries.
- Live entries are detected.
- Expired entries are treated as absent and removed.
- Clear returns true only when an entry existed.

## Limitations
These controls affect only the current process-local memory map. They do not erase database rows, application logs, provider-side records, or other storage systems.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.