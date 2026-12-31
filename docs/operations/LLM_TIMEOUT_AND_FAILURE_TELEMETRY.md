# Sprint 560 — Bounded LLM timeout and failure telemetry

## Implementation
- Do not retry explicit request timeouts or caller cancellations; repeated attempts only multiply latency.
- Record model-list network and timeout failures in the same LLM failure telemetry used by chat-completion calls.

## Regression coverage
- Timeout errors are returned after one fetch attempt.
- Aborted model-list requests are returned after one fetch attempt.
- Existing retry behavior for retryable HTTP responses remains covered by the prior suite.

## Validation
Run:
```sh
pnpm vitest run server/_core/llm.test.ts
pnpm check
pnpm lint
```

No provider credentials, retry limits for HTTP statuses, production environment variables, or deployment targets are changed. Do not count this sprint as verified until CI passes.
