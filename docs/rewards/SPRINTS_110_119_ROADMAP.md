# SKYCOIN4444 — Next 10 sprints (110–119)

These are gated development milestones for the off-chain rewards simulation. A sprint marked planned is not implemented or validated.

## Sprint 110 — Disposable MySQL validation harness
Add a guarded integration test that only accepts a loopback MySQL server and a dedicated empty test database. Record server version and inspect actual table/index creation. Execution remains blocked until a disposable MySQL instance is supplied.

## Sprint 111 — Transactional repository interface
Define storage interfaces and a MySQL implementation plan for idempotent submissions, server-owned point policy, atomic daily caps, row-locked reviews, and one-time reversals. Keep it disconnected from routes.

## Sprint 112 — Independent-connection race tests
Exercise duplicate submissions, daily cap boundaries, simultaneous reviews, double reversals, and transaction rollback with separate database connections and deterministic barriers.

## Sprint 113 — Drizzle migration parity
Review Drizzle schema definitions and migration output against the validated manual DDL. Test fresh install and migration recovery only on disposable databases; no live db:push.

## Sprint 114 — Authentication and admin boundaries
Derive pseudonymous account references from authenticated sessions. Enforce server-side admin authorization for review/reversal and prove that client-supplied identities are ignored.

## Sprint 115 — Read-only rewards history
After all prior gates pass, add authenticated, rate-limited read-only history and simulated-balance access with minimal response DTOs. No public or unauthenticated reads.

## Sprint 116 — Controlled submission/review workflows
Add narrow, disabled-by-default submission and admin review procedures with server-side policy, idempotency, audit reason codes, validation, and abuse controls.

## Sprint 117 — Privacy and operations
Implement retention/deletion rules, data minimization, secret-safe logs, metrics, alerting, incident response, and recovery documentation.

## Sprint 118 — Security and load validation
Run unit, integration, concurrency, authorization, privacy, migration, and load checks in isolated test infrastructure. Document evidence and unresolved risks.

## Sprint 119 — Release candidate and go/no-go
Prepare a release-candidate report, operational runbook, rollback plan, and independent review checklist. No production launch or migration is implied; those require separate explicit approval.

## Boundaries for every sprint
- Points are fictional off-chain simulation data with no cash value or redemption.
- No token minting/transfers, wallet connection, staking, swaps, payouts, or marketplace settlement.
- No staging or production database changes in these sprints.
- No deployment, spending, or financial feature activation without separate explicit authorization.
- Never claim a test or security gate passed without recorded execution evidence.
- Keep each sprint in its own branch and draft PR; do not auto-merge.
