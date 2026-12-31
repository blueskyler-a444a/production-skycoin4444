# Sprint 594 — Sky School catalog integrity

## Implementation
- Added a catalog validator for duplicate track, lesson, quiz, and badge identifiers.
- Checks lesson and quiz track references and course-to-track consistency.
- Checks lesson duration/order and required learner-facing content.
- Checks quiz pass thresholds, question completeness, option lists, and answer-key bounds.

## Verification
- Added a Vitest regression test asserting the published catalog has no integrity issues.
- CI must pass typecheck, lint, and the test suite before this sprint can be counted complete.

## Security and release
- Validation is read-only and does not alter catalog content, grading, rewards, or production flags.
- No database migration, merge, or deployment is included.
