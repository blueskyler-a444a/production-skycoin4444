# Sprint 535 — HOPE AI pricing snapshots

**Status:** Proposed implementation; CI and independent review pending.

## Change

Every HOPE AI metering result now includes a copy of the exact pricing model and input/output USD-per-million rates used for the calculation. This lets downstream usage records preserve the rates applied at request time even if configuration changes later.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

The focused test verifies the returned pricing snapshot matches the pricing configuration used for the request.

## Accounting boundary

A pricing snapshot documents configured rates, not provider invoices or proof of actual charges. Store it with usage evidence if historical reconstruction is required; protect user-linked usage records appropriately.
