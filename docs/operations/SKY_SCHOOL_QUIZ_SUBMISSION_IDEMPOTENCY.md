# Sprint 616 — Quiz submission idempotency

## Behavior
- Authenticated quiz submissions may include `clientRequestId` (8–64 ASCII letters, digits, underscores, or hyphens).
- The database enforces uniqueness for each user, quiz, and request ID. Concurrent retries resolve to the same persisted attempt.
- A duplicate retry reuses the original answers and stored score, does not write another attempt, does not duplicate the engagement event, and returns `alreadySubmitted: true` with zero newly reported XP.
- If a request ID is supplied but the database is unavailable, the mutation fails closed rather than claiming retry protection that cannot be guaranteed.
- Requests from older clients without a request ID remain backward compatible but do not receive cross-process idempotency.

## Migration
Apply `0058_sky_school_quiz_submission_idempotency.sql` before relying on client request IDs. The nullable column preserves existing rows and legacy submissions.

## Client contract
Generate one stable request ID when the learner starts a quiz submission. Reuse that exact ID for network retries of that submission. Generate a new ID for a genuinely new attempt. Do not reuse a request ID for a different quiz.

## Verification limits
The unique index is the concurrency boundary. Deployment of migration 0058 and runtime verification against the production MySQL service are separate release steps and are not performed by this sprint.
