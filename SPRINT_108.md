# Sprint 108 — Rewards schema validation foundation

## Delivered
- Added Node's built-in test-runner checks for the manual rewards DDL's tables, uniqueness constraints, foreign keys, status/decision constraints, and daily usage key.
- Added a MySQL validation runbook describing disposable-instance checks, safe migration rehearsal, transaction race tests, authorization, and privacy requirements.
- Preserved strict separation between the simulation ledger and all token/payment features.

## Branch
`sprint/108-rewards-schema-validation`

## Validation
Run the focused static suite:

```bash
node --test scripts/rewards-mysql-schema.test.mjs
```

These static tests are not MySQL integration tests and do not establish that the DDL executes successfully on the deployed MySQL version. No test result is claimed until executed in CI or a local repository environment.

## Not performed
- No MySQL instance provisioned or connected.
- No DDL applied to staging or production.
- No Drizzle schema journal changes.
- No repository adapter, HTTP/tRPC route, admin UI, or production rewards integration.
- No token transfer, wallet connection, payout, redemption, deployment, or spending.

## Next sprint
After review, execute the DDL against a disposable instance matching the actual MySQL version, then implement transactional repository functions and real concurrency tests before any route is exposed.
