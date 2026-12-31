# Sprint 545 — Total LLM retry deadline

**Status:** Proposed implementation; CI and independent review pending.

## Change

LLM provider calls now have a total retry deadline in addition to the per-attempt timeout. The default total deadline is 60 seconds; `LLM_TOTAL_TIMEOUT_MS` may be set from 5 to 300 seconds. Each attempt is bounded by the smaller of the per-attempt timeout and remaining total time. A backoff delay that would consume the remaining deadline is rejected without starting another retry.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

Tests cover total-timeout configuration bounds and a 429 response whose Retry-After delay exceeds the remaining total deadline.

## Operations

The total deadline includes retries and backoff, unlike `LLM_REQUEST_TIMEOUT_MS`, which is per attempt. It bounds the client wait; an aborted provider request may still need provider-side cancellation handling. No payment or production deployment is included.
