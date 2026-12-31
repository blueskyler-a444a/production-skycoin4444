# Sprint 550 — tRPC mapping for LLM capacity errors

**Status:** Proposed implementation; CI and independent review pending.

## Change

`LlmConcurrencyLimitError` now extends tRPC's `TRPCError` with code `TOO_MANY_REQUESTS`. The stable application-specific reason remains `LLM_CONCURRENCY_LIMIT`. This lets tRPC map provider-capacity rejection to HTTP 429 rather than treating it as an internal server error.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests verify the application reason code and tRPC's HTTP 429 mapping.

## Safety

This is error classification only. It does not add automatic retries at the client layer or change the configured concurrency limit.
