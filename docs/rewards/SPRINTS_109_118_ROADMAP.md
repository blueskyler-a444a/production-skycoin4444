# SKYCOIN4444 — Next 10 sprints (109–118)

This roadmap continues the off-chain rewards simulation work. Each sprint is a separately reviewable unit. The sequence is intentionally gated: no production integration is implied by a planned sprint.

## Sprint 109 — Correct static SQL assertions
Fix test assertions that incorrectly used regular expressions for SQL identifiers and parentheses. Establish a trustworthy baseline without claiming database validation.

## Sprint 110 — Disposable MySQL schema compatibility
Run the manual DDL only against a disposable MySQL instance matching the exact deployed version. Record server version, table definitions, constraints, indexes, and clean teardown. If no disposable database is available, stop at a reproducible test harness and mark execution blocked.

## Sprint 111 — Transactional repository design
Implement a repository adapter behind an explicit interface, with server-derived account references, allowlisted activity policy, idempotent submissions, atomic daily caps, locked review transitions, and single reversal semantics. Do not expose routes yet.

## Sprint 112 — Real database concurrency tests
Use independent database connections and synchronization barriers to test duplicate submissions, daily-cap races, review races, double reversals, and rollback after injected failures. Mocks alone do not satisfy this gate.

## Sprint 113 — Drizzle schema and migration review
Translate the validated DDL into Drizzle schema/migration artifacts only after compatibility review. Verify generated SQL against the manual schema and test fresh install plus rollback on disposable MySQL. Never run db:push against a live environment.

## Sprint 114 — Identity and authorization boundary
Define server-side mapping from authenticated sessions to opaque account references. Add explicit admin authorization checks for review/reversal, deny-by-default behavior, and tests proving client-supplied account/reviewer identifiers are ignored.

## Sprint 115 — Read-only simulation API
Add authenticated, rate-limited, read-only history and simulated-balance endpoints only if repository, migration, and auth gates have passed. Return minimal DTOs; no client write endpoint or financial integration.

## Sprint 116 — Controlled submission and review API
Add narrowly scoped submission and admin-review procedures with server-owned point policy, idempotency, audit reason codes, input validation, and abuse limits. Keep the feature disabled by default and test all authorization failures.

## Sprint 117 — Privacy, retention, and observability
Add data minimization, retention/deletion handling, access logging without secrets, operational metrics, alerting for abuse and database failures, and documented incident/rollback procedures.

## Sprint 118 — Release-candidate audit and launch decision
Run full unit, integration, migration, security, authorization, privacy, and load checks in a disposable/pre-production environment. Produce evidence and a go/no-go checklist. Any production activation, migration, deployment, or spending requires separate explicit authorization.

## Non-negotiable scope across all ten sprints
- Points are fictional off-chain simulation data with no cash value or redemption promise.
- No token minting/transfers, wallet connection, staking, swaps, marketplace settlement, payouts, or financial feature flags.
- No secrets in code, logs, fixtures, or commits.
- Never run migrations against staging or production as part of this roadmap.
- Do not claim tests, security, compatibility, or launch readiness without recorded execution evidence.
- Every sprint should be a separate branch and draft PR, chained to the previous reviewed branch; do not auto-merge.
