# Sprint 551 — Admin LLM operations endpoint

**Status:** Proposed implementation; CI and independent review pending.

## Change

Add `GET /api/llm-stats`, protected by the existing `requireAdmin` authentication/role check. The endpoint returns a timestamped snapshot containing LLM success/failure/fallback/retry counters, latency samples, active requests, concurrency capacity, available slots, and saturation state.

Responses use `Cache-Control: no-store`. The snapshot contains aggregate operational metadata only; prompts, completions, provider credentials, and user content are not included.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover the composed operations snapshot. Route authorization is delegated to the existing admin gate.

## Operations

The metrics are process-local and reset on restart. They are not a durable analytics source or a cross-instance total.
