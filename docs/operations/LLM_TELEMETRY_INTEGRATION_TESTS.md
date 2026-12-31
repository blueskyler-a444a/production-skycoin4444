# Sprint 543 — LLM telemetry integration coverage

**Status:** Proposed implementation; CI and independent review pending.

## Change

Extend the LLM client integration tests to assert that a retryable HTTP response increments the retry counter, a subsequent successful response records success and latency, and a non-retryable 404 records a failure without incrementing retries again.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

This is an integration-level check across `fetchWithBackoff`, `invokeLLM`, and the shared runtime stats module.

## Safety

Tests use mocked HTTP responses and do not contact a live provider or spend API credits.
