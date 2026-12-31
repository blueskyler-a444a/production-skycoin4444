# Rewards simulation: MySQL storage contract (Sprint 107)

## Scope

This is a persistence design for the **fictional, off-chain points simulator** introduced in Sprint 106. It does not create SKY44 tokens, money, balances redeemable for money, or a payment obligation. It must remain isolated from wallets, token transfers, marketplace settlement, payouts, staking, swaps, and financial feature flags.

The accompanying DDL is in `drizzle/manual/0058_rewards_simulation_ledger.sql`. It is deliberately in the manual migration area: this sprint does not add it to Drizzle's generated migration journal, apply it to any database, or change production services.

## Tables and invariants

- `rewards_simulation_events`: one event per globally unique idempotency key; server-derived integer points; explicit pending/approved/rejected/reversed state; one reversal per original event.
- `rewards_simulation_daily_usage`: one counter per pseudonymous account, activity code, and UTC calendar day. The composite primary key is the serialization point for daily-cap enforcement.
- `rewards_simulation_reviews`: append-only reviewer decisions and reason codes, separate from the event's current state.

Account and reviewer references must be opaque internal identifiers. Never store email addresses, PGP public keys, wallet addresses, names, or client-supplied identity claims in these tables. Activity codes and point values must come from server-owned policy, never from a client-supplied point amount.

## Required transaction protocol for the next implementation sprint

### Submit

1. Validate the authenticated user and map it server-side to a pseudonymous account reference.
2. Resolve the activity code and point amount from a server-owned allowlist.
3. Begin a database transaction and insert the pending event with its idempotency key.
4. If the unique idempotency constraint reports a duplicate, roll back and return the existing event; do not increment daily usage.
5. Ensure the daily-usage row exists, then select that row `FOR UPDATE`.
6. Compare the locked counter with the server-owned daily cap. If the cap is reached, roll back the event insert and return a stable cap error.
7. Increment the counter and commit the transaction.

The event insert must occur before the daily-usage lock so concurrent duplicate requests serialize on the unique idempotency key. Cap checks and the counter increment must be in the same transaction.

### Review

1. Require authenticated admin authorization from the server session; never trust a client-supplied reviewer reference or role.
2. Lock the event row `FOR UPDATE`; reject missing or non-pending events.
3. Insert an immutable review record and update the event state in the same transaction.
4. Return only a safe event DTO; do not expose internal database identifiers or unrelated account data.

### Reverse

1. Lock the original event row and require it to be approved.
2. Insert a reversal event with the negative server-calculated points and `reverses_event_id` set to the original.
3. Insert the review audit row and update the original state atomically.
4. Let the unique reversal constraint prevent a second reversal.

## Release gates

- Add Drizzle schema definitions and generated migration metadata only after validating the exact schema against the deployed MySQL version.
- Add repository functions with explicit transactions and concurrency tests using a real disposable MySQL instance.
- Test duplicate submissions from concurrent connections, cap-boundary races, approval/rejection races, and double-reversal races.
- Add admin authorization tests, privacy tests, migration rollback/backup rehearsal, and retention policy.
- Do not enable routes or UI until the above tests pass and a human reviews the implementation.
- Do not apply this manual DDL to staging or production in Sprint 107.

## Verification status

Sprint 107 contributes a reviewed schema draft and transaction contract only. No migration has been applied; no database, API, UI, or rewards account has been changed. The contract is not proof of production readiness.
