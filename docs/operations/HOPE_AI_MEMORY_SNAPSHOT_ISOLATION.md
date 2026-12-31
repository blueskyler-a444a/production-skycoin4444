# Sprint 766: detach HOPE conversation memory snapshots

## Change
The exported `getConversationMemory` read API now returns a detached snapshot. Message objects and all per-user arrays are copied so consumers cannot mutate the internal process-local store by changing a returned object. The memory update path uses a private mutable accessor so normal internal writes continue to work.

## Regression coverage
- Mutating returned message content does not change stored messages.
- Pushing entries into returned message/state/tone/breakthrough arrays does not affect a later read.

## Limitations
This is an in-process isolation boundary, not durable storage, cross-instance synchronization, or account-wide deletion.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.