# Sprint 771: bounded HOPE conversation message counter

## Change
Saturate the per-user lifetime message counter at `Number.MAX_SAFE_INTEGER`. This prevents integer precision loss after extreme long-lived process-local usage while preserving the counter's monotonic behavior.

## Regression coverage
- Confirm ordinary conversation writes increment the exposed counter.
- The increment operation is explicitly capped at the JavaScript safe-integer maximum.

## Verification
Run `npx vitest run server/hope-ai-reply.test.ts`, `npm run check`, and full CI before merge.