# SKYCOIN4444 — Sprint 27: Sky School

Date: 2026-12-22

## Delivered
- Added `skySchool.submitQuiz` that scores answers against a provided key, returns percent and pass/fail (>=70%), and updates enrollment progress.
- Added `skySchool.getLearningPath` that returns enrolled count, average progress, and completed courses for the current user.
- Existing course listing, enrollment, and lesson progress tracking remain intact.
- Added static regression tests in `scripts/sky-school.test.mjs`.

## Verification
- `node --test scripts/sky-school.test.mjs`: passed.

## Limitations
- Quiz answers are supplied by the client in this sprint (server-side question bank is a follow-up).
- No live database test was run.
- Reward issuance still gated by ENABLE_FINANCIAL_FEATURES.

## Next
Sprint 28 focuses on gamification (achievements, challenges, progression).
