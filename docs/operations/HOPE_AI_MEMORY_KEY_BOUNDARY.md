# Sprint 769: centralize HOPE memory key validation

## Change
Validate user identifiers inside the private mutable memory-store accessor. This protects every internal read/create/write caller, rather than relying on each exported API to remember validation independently.

## Regression coverage
- Invalid identifiers fail before a write can create an entry.
- Distinct valid identifiers retain isolated conversation state.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.