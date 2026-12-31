# Sprint 774: filter C1 controls from HOPE memory writes

## Change
Extend memory-write sanitization to remove C1 control characters (U+0080–U+009F), in addition to the already removed unsafe C0 controls and DEL. Newlines, tabs, and ordinary multilingual text remain supported.

## Regression coverage
- C1 controls are removed.
- Ordinary accented and CJK text remains intact.
- Newline and tab formatting remains intact.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.