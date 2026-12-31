# Sprint 529 — Persistent rate-limit result validation

**Status:** Proposed implementation; CI and independent review pending.

## Change

The MySQL rate-limit store now validates the row returned after an increment. Hit counts must be positive safe integers, timestamps must parse to a finite time, and the configured window must be a positive safe integer. Corrupt database state fails closed rather than returning a NaN counter or invalid reset time.

## Validation

```sh
pnpm vitest run server/_core/rate-limit-store.test.ts
```

Tests cover valid database rows, the no-row fallback after a successful upsert, corrupt hit counts, invalid timestamps, and invalid window sizes.

## Safety

This is validation around the existing persistent limiter. It does not alter database schema or production settings and does not authorize deployment.
