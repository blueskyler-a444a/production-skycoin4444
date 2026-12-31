# Sprint 563 — Safe HOPE AI provider fallback logging

## Implementation
- Keep the existing deterministic, mode-specific fallback when the model provider fails.
- Do not log provider-controlled exception messages, which can contain echoed prompts, credentials, or upstream diagnostics.
- Log only a stable error class and a fixed fallback message.

## Regression coverage
- Simulate a provider exception containing a fake secret and private prompt text.
- Confirm HOPE returns a non-empty fallback.
- Confirm the warning contains only the fixed message and error class.

## Validation
Run:
```sh
pnpm vitest run server/hope-ai-reply.test.ts
pnpm check
pnpm lint
```

This sprint does not alter provider configuration, fallback content, or user data. Do not count it as verified until focused tests and PR CI pass.
