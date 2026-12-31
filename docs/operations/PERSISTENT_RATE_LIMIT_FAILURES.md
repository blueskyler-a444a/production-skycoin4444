# Sprint 525 — Persistent rate-limit store failure behavior

**Status:** Proposed implementation; CI and independent review pending.

## Change

The MySQL rate-limit store now throws when the database is unavailable during an increment. The previous behavior returned `totalHits: 1` for every request, which did not count requests and silently bypassed configured limits.

Express rate-limit must retain its fail-closed store-error behavior (`passOnStoreError: false`, the default). Do not configure it to pass requests when the backing store fails.

## Validation

```sh
pnpm vitest run server/_core/rate-limit-store.test.ts
```

Tests cover a missing database, a rejected database write, and the factory's environment guard.

## Operational trade-off

Fail-closed rate limiting can reduce availability when MySQL is unavailable, but it avoids silently disabling abuse controls. Monitor database availability and rate-limit store errors. Recovery should restore the backing store rather than switch to an unbounded or unshared in-memory bypass.

No production migration or deployment is included in this sprint.
