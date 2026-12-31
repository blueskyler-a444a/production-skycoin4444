# Sprint 424 — HOPE AI daily quota policy

## Implemented
- Pure, deterministic policy evaluates daily request count, daily token usage, and per-request token ceiling.
- UTC midnight reset boundary is explicit and returned to callers.
- All counters and policy limits are validated as non-negative safe integers; policy limits must be positive.
- Tests cover allowed requests, each denial reason, UTC reset and invalid counters.

## Not yet enabled
This policy is not wired to a route or database in this sprint. Input token estimates and limits must be calculated server-side. Sprints 425–427 add durable usage reads and atomic reservations before public route integration. No user can bypass quotas because the public HOPE AI route is not activated by this change.
