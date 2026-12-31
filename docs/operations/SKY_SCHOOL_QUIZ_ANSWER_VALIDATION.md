# Sprint 568 — Sky School quiz answer bounds

## Implementation
- Added a shared quiz-answer validator that requires exactly one integer answer per question and checks each selected index against that question's actual option count.
- Applied the same per-question bounds in the authenticated quiz submission store before grading, recording attempts, or awarding mastery.
- Made the exported scoring helper fail closed for malformed answer arrays rather than accidentally crediting invalid values.

## Verification
- Added tests for valid answers, missing/extra answers, negative indexes, indexes beyond a question's options, non-array input, and defensive scoring.
- CI must pass before this sprint is counted complete.

## Scope
- No reward amounts, answer keys, database schema, or production flags are changed.
- No deployment is included.
