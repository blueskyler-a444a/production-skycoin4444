# Sprint 761: bound HOPE in-process conversation memory

## Change
The process-local HOPE conversation memory store now has a maximum of 10,000 user entries and a 24-hour inactivity retention window. Existing entries refresh their last-activity time on access. When admitting a new user at capacity, expired entries are pruned and the least recently active entry is evicted if necessary.

Per-user message, state, and tone histories are capped at 40 entries; breakthrough notes are capped at 20. The cumulative message counter remains intact for the lifetime of the in-memory entry.

## Limitations
This remains process-local convenience memory, not durable storage or a cross-instance shared store. Eviction and process restarts can remove memory. It does not delete database records, logs, or external provider data.

## Regression coverage
Tests cover inactivity expiry, capacity eviction, bounded per-user arrays, and cumulative message counts.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.