# Sprint 538 — Testable readiness dependency probe

**Status:** Proposed implementation; CI and independent review pending.

## Change

Extract the readiness dependency sequence into `runReadinessProbe`. It accepts an asynchronous dependency-acquisition function and a ping function, and applies one timeout to the entire sequence. The HTTP readiness route now uses this helper for dynamic DB loading, connection acquisition, and `SELECT 1`.

## Validation

```sh
pnpm vitest run server/_core/health-probes.test.ts
```

Tests cover successful acquisition and ping, missing dependency, stalled acquisition, and stalled ping.

## Limitation

Timeout bounds the response wait; it does not cancel an in-flight database acquisition or query. Driver and pool-level timeouts remain required.
