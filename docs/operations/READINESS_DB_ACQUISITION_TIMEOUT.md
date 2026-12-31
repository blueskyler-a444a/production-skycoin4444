# Sprint 532 — Bound readiness database acquisition

**Status:** Proposed implementation; CI and independent review pending.

## Change

The readiness timeout now wraps the full database check: dynamic DB module loading, connection acquisition through `getDb()`, and the `SELECT 1` ping. Previously, only the final query was inside the timeout, so a stalled connection acquisition could still hold the readiness request open.

## Validation

```sh
pnpm vitest run server/_core/health-probes.test.ts
```

A focused test simulates a stalled connection-acquisition step and verifies that the readiness timeout rejects before the query stage can begin.

## Limitation

The timeout bounds the HTTP readiness response but does not cancel an in-flight connection acquisition or SQL query. Database driver/pool timeouts remain necessary.

No production deployment or data mutation is included.
