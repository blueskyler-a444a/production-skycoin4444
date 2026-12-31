# Sprint 531 — Safe HOPE AI usage aggregation

**Status:** Proposed implementation; CI and independent review pending.

## Change

HOPE AI unit-economics aggregation now checks arithmetic overflow. Input/output token totals and billed micro-USD totals must remain safe integers. Aggregated provider cost must remain finite and non-negative. Invalid totals throw rather than silently losing precision or returning Infinity.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

Tests cover overflow in input tokens, combined token totals, billed micro-USD, and provider-cost aggregation, alongside normal valid metering.

## Accounting boundary

These are estimated unit-economics calculations, not invoices, charges, payouts, or settlement records. No financial operation is activated.
