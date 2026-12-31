# Sprint 760: bound HOPE prompt context

## Change
Add a final server-side prompt-context normalization boundary immediately before HOPE constructs provider messages. It keeps only the latest 12 valid user/assistant history entries, caps each history entry at 2,000 characters, caps persistent twin context at 3,000 characters, and caps the current user message at 4,000 characters. Malformed roles and non-string values are discarded.

Persistent twin context is now explicitly labeled as untrusted background reference data rather than instructions. This is defense in depth in addition to router-level validation.

## Regression coverage
- Latest-history retention and per-field character ceilings.
- Invalid roles, blank content, and malformed field types are rejected.
- The generation path uses the normalized message context.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.