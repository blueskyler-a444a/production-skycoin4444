# Sprint 595 — Sky School progress read consistency

## Implementation
- Added a strict database-read path for learner progress, mastery badges, and reward-claim reads.
- Process-local memory remains a fallback only when no database connection is configured.
- A configured database read failure now propagates instead of silently presenting potentially stale process-local state.
- Existing best-effort write behavior is unchanged in this sprint.

## Verification
- Review the changed read paths and run the Sky School store tests, typecheck, lint, and production build in CI.
- This sprint is not complete until the workflow reports success and the behavior is covered by automated tests.

## Security and release
- Read paths remain scoped by authenticated user ID.
- No schema migration, reward amount change, financial-feature change, merge, or deployment is included.
