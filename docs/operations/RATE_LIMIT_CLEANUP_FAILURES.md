# Sprint 540 — Rate-limit cleanup failure metric

**Status:** Proposed implementation; CI and independent review pending.

## Change

The MySQL rate-limit store now exposes a process-local `cleanupFailureCount` counter. If best-effort expired-row cleanup fails, the store increments this counter and logs a warning, then continues with the required request increment and result read. If the request-counting database operations fail, the request still fails closed.

## Validation

```sh
pnpm vitest run server/_core/rate-limit-store.test.ts
```

The test simulates a failed cleanup followed by successful counter operations and verifies both the result and failure counter.

## Operational notes

The counter is process-local and resets on restart. It is diagnostic telemetry, not a durable metric. Production monitoring should export it to the existing metrics/logging system before relying on it for alerting.
