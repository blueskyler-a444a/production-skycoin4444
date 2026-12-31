# Sprint 600 — Sky School release readiness checks

## Change
Adds a source-level release gate for Sky School's core safety invariants:
- Progress and quiz submission procedures remain authenticated.
- Quiz submissions validate answer arrays and score against server-side keys.
- Public quiz projection and private answer-key definitions remain present.
- Regression tests for malformed answers, tutor credential redaction, and bounded
  tutor output remain in the test suite.

Run with `node scripts/sky-school-release-checks.mjs` or
`node --test scripts/sky-school-release-checks.test.mjs`.

## Limits
This gate checks source structure only. It does not execute the application,
prove database migrations are applied, establish distributed rate limiting,
verify provider connectivity, run CI, or certify production readiness. Keep
unit/integration tests, independent review, and staging smoke tests as separate
release requirements.
