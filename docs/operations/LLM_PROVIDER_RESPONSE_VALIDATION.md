# Sprint 561 — Validate successful LLM provider payloads

## Implementation
- Treat malformed JSON from a successful chat-completion response as a provider failure.
- Reject chat-completion payloads that do not contain a usable first assistant message.
- Reject model-list payloads that do not contain a data array.
- Keep parser/provider diagnostics out of application exceptions.

## Regression coverage
- Invalid JSON on HTTP 200.
- Empty chat choices / missing assistant message.
- Model-list response missing its data array.

## Validation
Run:
```sh
pnpm vitest run server/_core/llm.test.ts
pnpm check
pnpm lint
```

The change does not alter provider credentials, model selection, retry policy, or deployment configuration. Do not count this sprint as verified until focused tests and PR CI pass.
