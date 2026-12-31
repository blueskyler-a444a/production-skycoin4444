# Sprint 744: HOPE AI completion-token ceiling

## Behavior

The optional `LLM_MAX_COMPLETION_TOKENS` environment variable caps the completion-token budget sent to the OpenAI-compatible provider for each invocation. When the variable is unset, existing request behavior is preserved. When set, it must be an integer from 1 through 1,000,000; malformed values fail closed before the provider request. Caller-supplied limits are clamped to the configured ceiling, and the ceiling is applied when the caller does not supply a limit.

## Operations

Set `LLM_MAX_COMPLETION_TOKENS` in the target environment to the desired per-request ceiling, then restart/redeploy the service through the normal reviewed release process. Do not assume this is an aggregate spend limit: it does not cap prompt tokens, daily usage, provider account spend, or usage across replicas.

## Verification

- `npx vitest run server/_core/llm-config.test.ts server/_core/llm.test.ts`
- Run the full repository CI before merge.
