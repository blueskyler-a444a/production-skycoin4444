# Sprint 549 — Typed LLM concurrency-capacity error

**Status:** Proposed implementation; CI and independent review pending.

## Change

When the per-process LLM concurrency limit is reached, the client now throws a typed `LlmConcurrencyLimitError` with stable code `LLM_CONCURRENCY_LIMIT` and HTTP-style status metadata `429`. Callers can distinguish capacity rejection from provider failures without parsing an error message.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

The concurrency test asserts the stable error code and status metadata.

## Integration note

The typed error exposes metadata for API-layer mapping. The application must explicitly map it to its chosen HTTP/tRPC error response; this change does not modify every route's error handler.
