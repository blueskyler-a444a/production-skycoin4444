# Sprint 528 — Persistent rate-limit window retention

**Status:** Proposed implementation; CI and independent review pending.

## Change

Each MySQL rate-limit store performs a best-effort cleanup of expired buckets at most once per hour. Cleanup is scoped to the store prefix. Rows are retained for at least 24 hours and for at least the configured window duration.

Cleanup errors are logged and do not bypass request counting; the actual increment remains required and fails closed if MySQL is unavailable.

## Validation

```sh
pnpm vitest run server/_core/rate-limit-store.test.ts
```

The focused test verifies cleanup cadence and that normal upsert/select counting continues.

## Operational notes

The cleanup uses the existing `rate_limit_windows` table and requires no schema migration. Monitor cleanup warnings and table size. The one-hour cadence is process-local, so multiple instances may issue the same idempotent delete; this is safe but may create duplicate maintenance queries.

No production deployment or database mutation is included.
