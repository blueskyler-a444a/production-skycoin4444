# Sprint 524 — HOPE AI guest-trial memory bounds

**Status:** Proposed implementation; CI and independent review pending.

## Changes

The in-process guest-trial map now prunes expired entries periodically and caps distinct identities at 10,000. When the cap is reached, new identities fail closed rather than growing memory without bound. Existing identities continue to be evaluated against their stored window.

## Validation

```sh
pnpm vitest run server/hope-ai-guest-trial.test.ts
```

Coverage includes trial limits, cookie parsing, identity precedence, cookie flags, expiry, pruning, and capacity exhaustion.

## Important limitation

This remains a process-local, in-memory limiter. It is not shared across application instances, does not survive restarts, and is not an authoritative abuse-prevention boundary for a horizontally scaled deployment. Production-grade guest quotas require a shared atomic store, trusted proxy/IP configuration, and monitoring. This sprint does not claim to solve distributed quota enforcement.

## Safety

No production deployment, database migration, payment, wallet, or token operation is included.
