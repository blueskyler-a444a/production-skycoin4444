# Sprint 742: HOPE AI provider response validation

## Behavior
- Validate the top-level chat completion envelope before it is returned to application code.
- Require a non-empty response ID and model, a finite creation timestamp, and at least one choice.
- Validate assistant message roles, content-part types, finish reasons, optional tool-call shapes, and optional non-negative usage counters.
- Reject malformed successful HTTP responses with a stable generic error. Provider response bodies are not copied into the error.

## Verification
Run the focused LLM tests and the repository checks before merge:
- `npm run test:pgp-llm`
- `npm run check`

## Scope
This validates the provider envelope and common response fields. It does not validate application-specific JSON against a caller-supplied JSON Schema, guarantee provider semantic correctness, or prove production provider behavior.
