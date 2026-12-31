# Sprint 598 — Sky School quiz abuse controls

## Policy
Authenticated quiz submissions are limited to five attempts per user in a rolling
60-second window. The limiter runs after authentication and request-schema
validation, but before grading or recording an attempt. Rejected requests receive
tRPC's TOO_MANY_REQUESTS error code and do not create quiz attempts or rewards.

## Scope and limitations
The limiter is process-local. It protects a single application process but is
not a distributed quota across multiple replicas and resets on process restart.
A shared Redis/database-backed limiter is required for a fleet-wide enforcement
guarantee. Monitor rejected submissions and revisit the threshold using real
traffic data before production rollout.

## Verification
Unit tests cover the configured threshold, per-user isolation, window expiry,
and ensuring rejected requests do not consume additional capacity. CI, review,
and deployment verification remain separate release requirements.
