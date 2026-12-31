# Sprint 541 — LLM max-token input validation

**Status:** Proposed implementation; CI and independent review pending.

## Change

The OpenAI-compatible LLM client now requires an explicitly supplied `maxTokens`/`max_tokens` value to be a positive safe integer. Zero, negative, fractional, non-finite, and unsafe values are rejected before the provider request is sent. Omitted values retain the existing model-specific defaults.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover valid defaults and values plus invalid numeric inputs.

## Safety

This prevents malformed token-limit settings from reaching the provider. It does not impose a model-specific spend ceiling; provider context limits and application-level budget controls remain separate requirements.
