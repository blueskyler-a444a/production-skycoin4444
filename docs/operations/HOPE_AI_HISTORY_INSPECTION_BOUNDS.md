# Sprint 762: bound HOPE conversation-history inspection

## Change
The prompt normalizer now scans backward through at most 64 conversation-history entries to collect the latest 12 valid user/assistant turns. This preserves chronological order in the resulting prompt while preventing a malformed or oversized direct-call history array from forcing an unbounded full-array filter/map pass.

## Regression coverage
- Existing latest-12 valid history behavior remains covered.
- A history with 64 trailing invalid entries does not cause older entries outside the inspection budget to be included.
- Per-message and aggregate prompt-context character limits remain in place.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.