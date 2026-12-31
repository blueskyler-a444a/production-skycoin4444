# Sprint 752: extract text from multimodal HOPE AI responses

## Changes

The HOPE AI response engine now accepts either a plain string or an array of provider content parts. It joins only parts explicitly marked `type: "text"`, ignores image/file/unknown parts in the text-only chat renderer, and caps extracted text at 16,000 characters.

If a response contains no usable text, the existing safe fallback message is used.

## Verification

Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.
