# Sprint 755: enforce character ceilings on HOPE AI replies

## Changes

The shared HOPE reply guard now enforces both word/sentence limits and a mode-specific character ceiling:

- Companion: 1,600 characters.
- Dating wingman and shop stylist: 2,600 characters.
- Sky School tutor and code coach: 4,000 characters.

When clipping is needed, it prefers a nearby word boundary and adds an ellipsis. It still handles a single extremely long unbroken token.

## Verification

Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
