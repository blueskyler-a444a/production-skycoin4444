# Sprint 559 — Safe LLM provider errors

## Implementation
- Keep provider response bodies out of application exceptions for chat-completion and model-list failures.
- Preserve the operation name and HTTP status for operational diagnosis.
- Avoid propagating provider-controlled prompt echoes, credentials, and internal diagnostics into logs or API error handling.

## Regression coverage
- Chat-completion error bodies containing a fake API key and private prompt text are not exposed.
- Model-list error bodies containing authorization material are not exposed.
- Non-retryable client errors remain a single provider request.

## Validation
Run:
```sh
pnpm vitest run server/_core/llm.test.ts
pnpm check
pnpm lint
```

This sprint does not change provider configuration, API keys, retry policy, user limits, or production deployment. Do not count it as verified until the focused tests and PR CI pass.
