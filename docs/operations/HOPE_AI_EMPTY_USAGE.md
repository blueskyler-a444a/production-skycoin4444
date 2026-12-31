# Sprint 536 — Zero-length token estimates

**Status:** Proposed implementation; CI and independent review pending.

## Change

The text-based token estimator now returns zero for an empty string. Previously it forced a minimum of one token even when the prompt or completion contained no characters. Non-empty strings retain the existing approximate four-characters-per-token heuristic.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

Tests verify empty prompt/completion estimation and preserve the provider-usage paths.

## Accounting boundary

Text-derived token counts remain estimates. This correction removes a phantom estimated token; it does not change any payment or settlement behavior.
