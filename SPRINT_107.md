# Sprint 107 — Rewards MySQL schema foundation

## Delivered
- Added a manual-review MySQL DDL draft for simulation events, daily usage counters, and append-only reviewer decisions.
- Added a storage contract specifying idempotent submission ordering, row-level locking for daily caps, authenticated review, and one-time reversal semantics.
- Kept the work isolated from SKY44, wallets, payments, marketplace settlement, payouts, and financial features.

## Branch
`sprint/107-rewards-mysql-schema`

## Explicitly not done
- No Drizzle generated schema or migration journal changes.
- No database migration was applied.
- No API/tRPC route, UI, or production repository integration was added.
- No production or staging deployment, wallet connection, token transfer, payout, or spending.

## Verification
- DDL and transaction contract are authored for review.
- No MySQL instance was available in this change to execute or validate the DDL.
- No tests or CI success are claimed.

## Next sprint
Implement the repository layer against the approved schema, generate Drizzle metadata, and add MySQL concurrency tests. Do not expose rewards routes until admin authorization and transactional behavior are proven.
