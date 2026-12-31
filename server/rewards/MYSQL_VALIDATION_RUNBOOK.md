# Rewards simulation MySQL validation runbook — Sprint 108

## Current state

The schema remains a manual-review DDL draft at `drizzle/manual/0058_rewards_simulation_ledger.sql`. The existing TypeScript rewards ledger remains in-memory and test-only. This runbook does not authorize applying the DDL or connecting the prototype to a live service.

## Local static checks

Run:

```bash
node --test scripts/rewards-mysql-schema.test.mjs
```

These tests validate expected SQL constraints and documentation. They do **not** prove that MySQL accepts the DDL or that locking is correct.

## Disposable MySQL validation required before integration

1. Provision a disposable MySQL instance matching the exact deployed major/minor version.
2. Create a fresh empty database and record `SELECT VERSION()`.
3. Apply the DDL manually to that disposable database only; capture complete stdout/stderr.
4. Inspect `SHOW CREATE TABLE` for all three tables and verify indexes, foreign keys, nullability, and CHECK constraints.
5. Apply the DDL a second time in a fresh disposable database only after an idempotent migration strategy is designed. The current draft is not guaranteed safe for blind reruns because standalone index creation statements are not conditional.
6. Verify rollback by dropping only the disposable database and recreating it from scratch. Do not test destructive rollback against staging or production.

## Required concurrency tests for the actual repository implementation

Use independent MySQL connections and explicit barriers to force overlap:

- Same idempotency key submitted concurrently: exactly one event and one usage increment.
- Different keys at the daily cap boundary: no more than the policy cap may commit.
- Same pending event reviewed concurrently: exactly one review transition may commit.
- Same approved event reversed concurrently: exactly one reversal event may commit.
- Transaction failure after event insert or usage increment: no partial state may remain.

A mocked pool or static SQL inspection is not a substitute for these database tests.

## Authorization and privacy

- Derive account references from the authenticated server session; ignore client-supplied account/reviewer identities.
- Perform admin checks server-side before entering review transactions.
- Store opaque references only; never store email, PGP keys, wallet addresses, or personal profile fields.
- Add retention, access logging, and export/deletion handling before any user-facing launch.

## Explicit exclusions

No rewards HTTP/tRPC endpoints, admin UI, token transfer, wallet connection, cash redemption, staking, marketplace settlement, payout, financial feature activation, staging migration, production migration, deployment, or spending is part of this sprint.
