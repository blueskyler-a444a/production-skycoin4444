# Sprint 764: validate HOPE memory user identifiers

## Change
Validate the key used by the process-local HOPE conversation memory map before reading, creating, or deleting an entry. Identifiers must be non-empty strings, no longer than 128 characters, have no surrounding whitespace, and contain no ASCII control characters. Invalid identifiers fail with a stable generic error instead of creating oversized or ambiguous map keys.

## Regression coverage
- Valid identifiers are returned unchanged.
- Empty, whitespace-padded, control-containing, non-string, and oversized values are rejected.
- Invalid lookup does not create a memory entry.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.