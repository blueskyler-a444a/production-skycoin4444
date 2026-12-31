# Sprint 759: strip C1 controls from HOPE provider text

## Change
Extend the shared provider-text sanitizer to remove C1 control characters (U+0080–U+009F) in addition to unsafe C0 controls and DEL. Newlines and tabs remain preserved by the normalizer.

## Regression coverage
- Includes representative C1 characters U+0085 and U+009F in provider text.
- Confirms ordinary text, newlines, and tabs remain usable.
- Existing string and multimodal extraction tests exercise the same shared normalizer.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.