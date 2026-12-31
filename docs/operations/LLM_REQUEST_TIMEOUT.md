# Sprint 544 — Configurable bounded LLM request timeout

**Status:** Proposed implementation; CI and independent review pending.

## Change

The OpenAI-compatible LLM client supports an optional `LLM_REQUEST_TIMEOUT_MS` environment setting. The default remains 20 seconds per provider attempt. Configured values must be whole milliseconds between 1,000 and 120,000; invalid values fail closed before the provider request.

The timeout is per attempt, not a total end-to-end deadline. Retry attempts and backoff can extend total request duration.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover the default, valid overrides, and lower/upper bounds.

## Operations

Set the variable in the service environment and redeploy only through the normal reviewed release process. A longer timeout increases the time a request can hold resources; this setting is not a cost ceiling or concurrency limit.
