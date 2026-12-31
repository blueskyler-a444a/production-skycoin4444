# Sprint 765: normalize HOPE conversation memory writes

## Change
The in-process memory write boundary now accepts runtime-unknown message, tone, and emotional-state values. Non-string message values become empty strings; unsafe C0/DEL control characters are removed while newlines and tabs are preserved; each message remains capped at 2,000 characters. Invalid tone/state values fall back to empathetic/neutral.

## Regression coverage
- Malformed message values do not throw or persist object data.
- Control characters are removed while ordinary formatting remains.
- Oversized messages are clipped.
- Invalid tone and state values are normalized to safe defaults.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.