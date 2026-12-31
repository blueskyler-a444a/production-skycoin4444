# Sprint 539 — LLM retry telemetry

**Status:** Proposed implementation; CI and independent review pending.

## Change

The LLM runtime stats now count provider retry attempts for retryable HTTP responses and network errors. The counter is separate from final success/failure totals, so one request with multiple retries is still one final request outcome and multiple retry attempts.

## Validation

```sh
pnpm vitest run server/_core/llm-stats.test.ts
```

Tests cover retry increments and reset behavior alongside latency and outcome metrics.

## Privacy and operations

Retry telemetry is aggregate process-local metadata. It does not store prompts, completions, API keys, or user content.
