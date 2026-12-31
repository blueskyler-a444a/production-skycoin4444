# Sprint 596 — Sky School badge uniqueness

## Existing persistence constraint
The Sky School mastery-badge table already defines a unique index on (user_id, badge_id). The insert path uses an upsert, so the database prevents duplicate persisted rows for the same learner and badge.

## Change in this sprint
The process-local fallback now performs a second duplicate check immediately before adding a badge. This closes the race window created when concurrent quiz submissions both await the initial badge read.

## Verification still required
- Add automated concurrent-award tests using the repository's existing test harness.
- Run the focused test suite, typecheck, lint, and CI.
- Verify the deployed database has the unique index; schema source alone does not prove a production migration was applied.

## Scope
No token reward, payout, or financial-feature behavior is changed. This sprint is not complete until test and CI evidence is recorded.
