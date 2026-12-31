# Sprint 534 — Partial provider token usage

**Status:** Proposed implementation; CI and independent review pending.

## Change

HOPE AI metering now preserves each valid provider token count independently. If the provider reports prompt tokens but omits completion tokens (or vice versa), the known count is retained and only the missing/invalid field is estimated from text. The usage source is reported as `mixed` in that case.

## Validation

```sh
pnpm vitest run shared/hope-ai-metering.test.ts
```

Tests cover prompt-only usage, completion-only usage, invalid partial usage, and zero-token provider responses.

## Accounting boundary

Estimated fields remain estimates. Do not present mixed provider/estimated usage as fully provider-reported usage or as a provider invoice.
