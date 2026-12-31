# Sprint 533 — Provider-specific HOPE AI pricing

**Status:** Proposed implementation; CI and independent review pending.

## Change

HOPE AI metering now accepts explicit provider/model token rates. The existing Groq model remains the default for backwards compatibility, while callers using another provider can supply its model name and input/output USD-per-million rates. The selected model is returned with the metering result for auditability.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

Tests verify custom pricing calculations, billed amount calculation, returned model identity, and rejection of missing models or invalid rates.

## Accounting boundary

The rates are configuration inputs and produce estimates. They must be updated from the provider's current published pricing and are not invoices or confirmed charges. No payment or settlement integration is enabled.
