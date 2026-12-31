# Sprint 542 — Centralized max-token resolution

**Status:** Proposed implementation; CI and independent review pending.

## Change

The LLM client now resolves `max_tokens` and `maxTokens` through one exported helper. The snake_case alias takes precedence when supplied, and the chosen value passes through the same positive-safe-integer validation before it enters the provider payload.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover snake_case precedence, camelCase fallback, omitted values, and rejection of an invalid preferred alias.

## Safety

This is input normalization only. It does not change model defaults, provider spend limits, or financial behavior.
