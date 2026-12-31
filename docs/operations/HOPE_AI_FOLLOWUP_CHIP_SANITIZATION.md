# Sprint 757: sanitize HOPE follow-up chip labels

## Change
Follow-up chip labels now pass through the shared provider-text normalizer before whitespace is collapsed and list/quote decoration is removed. This strips unsafe C0/DEL control characters and prevents embedded whitespace from producing malformed multi-line chip labels.

## Regression coverage
- Removes NUL and DEL from chip labels.
- Collapses tabs and repeated whitespace.
- Handles embedded newlines without returning multi-line labels.
- Existing word-count and character limits remain enforced by the existing validation path.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.