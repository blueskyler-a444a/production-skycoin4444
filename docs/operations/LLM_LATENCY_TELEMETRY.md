# Sprint 537 — LLM request latency telemetry

**Status:** Proposed implementation; CI and independent review pending.

## Change

The shared LLM runtime stats now record the last and average provider-request latency and the number of valid latency samples. `invokeLLM` records elapsed time for successful responses and failed requests, including network errors and non-2xx responses.

Invalid latency samples are ignored. Existing success/failure counters and fallback counters remain separate.

## Validation

```sh
pnpm vitest run server/_core/llm-stats.test.ts
```

Tests cover successful and failed request latency, average calculation, invalid samples, fallback counters, and reset behavior.

## Privacy and operations

Only aggregate timing and status metadata are recorded here; prompts, completions, credentials, and user content are not added to these metrics. Latency metrics are process-local and reset on restart; they are not a durable analytics store.
