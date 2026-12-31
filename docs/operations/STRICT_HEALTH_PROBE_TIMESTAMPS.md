# Sprint 526 — Strict health-probe timestamps

**Status:** Proposed implementation; CI and independent review pending.

## Change

The health-probe timestamp helper now accepts RFC3339 date-time values with an explicit UTC marker or numeric offset, and rejects date-only strings, impossible calendar dates, out-of-range clock fields, and invalid offsets.

## Validation

```sh
pnpm vitest run server/_core/health-probes.test.ts
```

Existing liveness/readiness payload contracts remain unchanged. The change tightens validation only; it does not alter probe routing or readiness dependencies.

## Safety

No production deployment, database mutation, payment, wallet, or token operation is included.
