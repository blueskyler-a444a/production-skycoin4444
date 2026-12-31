# Sprint 548 — LLM concurrency snapshot

**Status:** Proposed implementation; CI and independent review pending.

## Change

Expose a read-only snapshot of process-local LLM concurrency: active requests, configured maximum, available slots, and whether the process is saturated. This gives future admin/operations surfaces a single consistent view rather than reconstructing counts.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests verify capacity and available-slot values before, during, and after a provider operation.

## Limitation

The snapshot is process-local and not a cluster-wide view. It should not be used as a distributed quota or as a substitute for infrastructure-level autoscaling metrics.
