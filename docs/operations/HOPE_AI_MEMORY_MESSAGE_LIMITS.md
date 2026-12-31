# Sprint 763: cap stored HOPE conversation message content

## Change
Each user and assistant message retained in process-local HOPE conversation memory is capped at 2,000 characters. This complements the 40-message per-user history cap and the store-level user/TTL limits introduced in Sprint 761.

## Regression coverage
- Oversized user messages are clipped to 2,000 characters before storage.
- Oversized assistant messages are clipped to 2,000 characters before storage.
- Existing per-user history count and cumulative message counter behavior remains covered.

## Limitations
This remains bounded in-memory convenience data, not durable conversation storage or account-wide deletion. It is not a guarantee of total process memory usage because other application stores and runtime allocations are separate.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.