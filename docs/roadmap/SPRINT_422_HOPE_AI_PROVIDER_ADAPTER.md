# Sprint 422 — HOPE AI provider-independent adapter

## Implemented
- Added a server-only provider interface and normalized request/response types.
- Added OpenAI-compatible and native Anthropic Messages adapters.
- Provider selection is explicit through server environment variables; there is no silent provider fallback.
- Both adapters normalize input/output token counts, provider/model identity, request ID, and latency.
- Requests have bounded message count, content size, output-token count, and temperature.
- Provider URLs must use HTTPS and cannot embed credentials.
- Provider error messages omit response bodies to avoid echoing prompts or provider diagnostics.
- Added mocked unit tests for both adapters, configuration failures, URL validation, usage normalization, and request validation.

## Configuration
For an OpenAI-compatible endpoint (OpenAI, Groq, or another compatible service):
- `HOPE_AI_PROVIDER=openai-compatible`
- `HOPE_AI_API_KEY` — server-side secret
- `HOPE_AI_MODEL` — explicit model ID
- `HOPE_AI_BASE_URL` — optional; defaults to OpenAI's API base URL

For Anthropic:
- `HOPE_AI_PROVIDER=anthropic`
- `ANTHROPIC_API_KEY` — server-side secret
- `HOPE_AI_MODEL` — explicit model ID
- `HOPE_AI_BASE_URL` — optional; defaults to Anthropic's API host

Do not put any of these secrets in Vite-prefixed variables or client bundles.

## Not yet implemented
This adapter is a transport boundary, not a public production AI feature. It does not yet provide:
- MySQL usage ledger or transactional quota reservation;
- per-user daily quotas or global monthly spend circuit breaker;
- prompt/response retention policy, encryption, or user deletion workflow;
- authentication-bound tRPC procedure or rate limiting;
- provider pricing registry or reliable monetary cost calculation;
- retrieval-augmented generation and source citations;
- evaluation dataset and CI quality gates.

Do not expose this adapter to public users until those controls are implemented and reviewed. No production provider call, database migration, signup, billing, or deployment was performed.

## Verification
Tests were authored but not executed in this GitHub-only workflow. Run:
```sh
pnpm exec vitest run server/_core/hope-ai-provider.test.ts
pnpm check
```
