# Sprint 530 — Bounded readiness probe

**Status:** Proposed implementation; CI and independent review pending.

## Change

The `/api/ready` endpoint now bounds its database `SELECT 1` probe to three seconds. A stalled query returns through the existing not-ready/degraded response path rather than waiting for the broader request timeout.

The timeout does not cancel the underlying database query; it only bounds how long the health endpoint waits for its result. Database driver timeouts and pool controls remain necessary.

## Validation

```sh
pnpm vitest run server/_core/health-probes.test.ts
```

Tests cover the default timeout, successful completion before the deadline, timeout behavior, and invalid timeout values.

## Safety

This changes readiness response latency only. It does not change liveness behavior, deploy the service, or mutate production data.
