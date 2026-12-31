# Sprint 523 — HOPE AI metering invariants

**Status:** Proposed implementation; CI and independent review pending.

## Scope

Harden the shared HOPE AI metering helpers against invalid token counts and monetary values. Token counts must be non-negative safe integers before provider cost calculations. USD and micro-USD conversion rejects negative, non-finite, and unsafe values. Unit-economics aggregation validates each event before summing.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

The tests cover provider usage fallback, integer token counts, cost and margin validation, rounding to micro-USD, aggregate validation, and a normal metering turn.

## Accounting boundary

The helper computes estimates using configured provider rates and a margin multiplier. It is not a payment ledger, invoice, settlement, payout, or proof of actual provider billing. No charge is collected and no balance is moved by this change. Never present estimated provider costs as confirmed invoices.

## Safety

This sprint changes validation in shared accounting helpers only. It does not activate payments, wallet custody, token transfers, or production financial operations.
