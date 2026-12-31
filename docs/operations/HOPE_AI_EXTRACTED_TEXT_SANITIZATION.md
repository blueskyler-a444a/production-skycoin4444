# Sprint 756: sanitize extracted HOPE provider text

## Change
The shared provider-content extractor now applies the same newline normalization and unsafe C0/DEL control-character removal used by the reply guard. This protects both plain-string and multimodal text-part responses before they enter the chat rendering path. Image, file, and unknown parts remain ignored, and the existing 16,000-character extraction ceiling remains in place.

## Regression coverage
- Plain string provider output containing NUL and DEL is normalized.
- Multimodal text parts containing control characters are normalized independently.
- Existing text extraction, ignored-part, empty-content, and size-cap behavior remains covered.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and the complete CI workflow before merge.