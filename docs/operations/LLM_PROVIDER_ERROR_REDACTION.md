# Sprint 553 — Redact LLM provider error bodies

**Status:** Implemented in branch; CI and independent review pending.

## Change

LLM chat invocation and model-list failures now expose only the operation name and HTTP status. The provider response body is cancelled rather than copied into an application exception.

Provider response bodies are untrusted. They can contain echoed prompts, request metadata, or other sensitive diagnostic content. Avoiding the body in thrown errors reduces the chance that it reaches logs, telemetry, client responses, or support screenshots.

## Validation

Run:

```sh
pnpm vitest run server/_core/llm.test.ts
pnpm check
```

The regression test returns a sentinel diagnostic body from both provider endpoints and asserts that neither error message contains it.

## Scope and limitations

- HTTP status remains available for operational classification.
- Provider-specific response details are intentionally omitted; investigate upstream using provider-side request identifiers and secure provider logs.
- This change does not alter retry policy, provider credentials, or deployment configuration.
- CI and production deployment verification are still required before marking this sprint production-complete.
