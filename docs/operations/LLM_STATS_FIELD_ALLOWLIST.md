# Sprint 552 — LLM operations stats field allowlist

**Status:** Proposed implementation; CI and independent review pending.

## Change

The admin LLM operations snapshot now explicitly copies only approved operational fields from runtime stats. This prevents future fields added to the underlying configuration or stats object from being exposed automatically by the admin endpoint.

## Validation

```sh
pnpm vitest run server/_core/llm.test.ts
```

A test sets a provider API key to a sentinel value and verifies the serialized operations snapshot does not contain it or an `apiKey` field.

## Security

The endpoint remains admin-protected and no-store. The allowlist is defense in depth; never place credentials, prompts, completions, or user content in operational stats.
