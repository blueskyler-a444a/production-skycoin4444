# Sprint 748: bound HOPE AI guest trial memory

## Changes

- Cap the process-local guest-trial map at 10,000 entries.
- Prune expired 24-hour entries before admitting new trial keys.
- When at capacity, evict the entry with the earliest reset time.
- Accept only bounded, URL-cookie-safe guest cookie identifiers.
- Normalize oversized IP and direct trial keys to bounded fallback keys.
- Add tests for cookie validation, expiry cleanup, capacity eviction, and oversized keys.

## Limitations

The guest-trial map remains process-local. It is not a durable or cross-replica quota, and eviction can allow a previously tracked guest to receive a fresh in-memory trial. A shared persistent rate-limit store is still needed for authoritative production-wide enforcement.

## Verification

Run `npx vitest run server/hope-ai-guest-trial.test.ts`, `npm run check`, and full CI before merge.
