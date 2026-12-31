# Sprint 758: bound HOPE multimodal provider content

## Change
Multimodal provider content extraction now inspects at most 256 parts and retains at most 16,000 normalized text characters. This bounds work before joining content, rather than relying only on truncating the final string. Image, file, and unknown parts remain ignored.

## Regression coverage
- Text beyond the 256-part inspection budget is not processed.
- Aggregate text from many parts remains capped at 16,000 characters.
- Existing string, sanitization, and multimodal extraction behavior remains covered.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.