# Sprint 754: strip unsafe control characters from HOPE AI text

## Changes

The shared HOPE text normalizer now removes C0 control characters and DEL from provider text while retaining line breaks and tabs. The cleanup is applied through the existing reply parsing and length-guard path.

A regression test uses actual control characters and verifies that ordinary text, line breaks, and tabs remain usable.

## Verification

Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
