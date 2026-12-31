# Sprint 562 — Bound HOPE AI prompt context

## Implementation
- Keep only the latest 12 valid user/assistant history messages.
- Limit each history message to 2,000 characters.
- Limit retrieved persistent user memory to 3,000 characters and label it as untrusted background data, not model instructions.
- Limit the current user message to 4,000 characters.
- Ignore malformed history entries and unexpected roles.

## Regression coverage
- Long histories are reduced to the latest 12 messages.
- Oversized messages and memory are capped.
- Invalid roles and non-string content are discarded.

## Validation
Run:
```sh
pnpm vitest run server/hope-ai-reply.test.ts
pnpm check
pnpm lint
```

No database memory, user profile, or stored conversation data is changed. Limits apply only to the context sent to the model. Do not count this sprint as verified until focused tests and PR CI pass.
