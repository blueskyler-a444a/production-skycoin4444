# Sprint 547 — Active LLM request telemetry

**Status:** Proposed implementation; CI and independent review pending.

## Change

The LLM runtime stats now expose the number of provider operations currently in flight. The process-local concurrency guard increments the metric when a slot is acquired and decrements it in `finally`, including when the provider call fails.

## Validation

```sh
pnpm vitest run server/_core/llm-stats.test.ts server/_core/llm.test.ts
```

Tests verify active counts during concurrent work, slot release after completion and errors, and protection against negative counts.

## Limitation

The count is process-local and resets on restart. It is not a durable metric or a cross-instance concurrency total.
