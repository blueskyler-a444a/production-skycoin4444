# Sprint 564 — Bound HOPE AI reply output

## Implementation
- Add a character ceiling in addition to existing sentence and word limits.
- Companion output is capped at 1,600 characters.
- Dating and shop-stylist output is capped at 2,600 characters.
- Tutor and code-coach output is capped at 4,000 characters.
- Apply the cap before sentence and word processing so oversized single-token output cannot bypass limits.

## Regression coverage
- Very long unbroken model output is capped.
- Tutor mode retains a larger bounded response while respecting its word limit.

## Validation
Run:
```sh
pnpm vitest run server/hope-ai-reply.test.ts
pnpm check
pnpm lint
```

This is an output guard, not a guarantee of model quality or factual correctness. Do not count the sprint as verified until focused tests and PR CI pass.
