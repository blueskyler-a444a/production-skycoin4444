# Sprint 546 — LLM provider concurrency guard

**Status:** Proposed implementation; CI and independent review pending.

## Change

The LLM client now limits concurrent provider operations per Node.js process. The default is 10 active requests; `LLM_MAX_CONCURRENT_REQUESTS` may be set from 1 to 100. When the process is at capacity, new provider operations fail fast rather than queueing without a bound. Slots are released in `finally`, including on network errors and provider failures.

The guard covers chat completions and model-list requests, including their retry/backoff time.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover configuration bounds, rejection at capacity, release after success, and release after failure.

## Limitation

This is process-local, not a distributed quota. With multiple application instances, total concurrency can be the per-process limit multiplied by the instance count. A shared queue or distributed semaphore would be needed for a global cap.
