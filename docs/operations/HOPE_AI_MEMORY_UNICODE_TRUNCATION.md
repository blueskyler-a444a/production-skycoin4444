# Sprint 776: Unicode-safe HOPE memory truncation

## Change
Apply the 2,000-character storage cap to Unicode code points before joining the sanitized text. This prevents JavaScript UTF-16 slicing from cutting a supplementary-plane character (such as emoji) between its surrogate halves.

## Regression coverage
- Place an emoji exactly at the final allowed code-point position.
- Confirm the character is preserved whole and the output remains capped.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.