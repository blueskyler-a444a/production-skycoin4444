# Sprint 110 — Disposable MySQL validation harness

## Delivered
- Added an opt-in Node integration test for the manual rewards DDL.
- The test requires a loopback MySQL host and a database name prefixed with `skycoin_rewards_test_`.
- It refuses to run against non-local hosts or a database that already contains any of the target rewards tables.
- It records the MySQL version and inspects created tables and indexes.
- Added a dedicated package script and runbook.

## Validation status
Not executed: no disposable MySQL instance was available in this session. The harness is source code only until run by a developer.

## Safety
The test does not drop databases or tables. Use a disposable database and discard it after the run. Do not use staging or production. No application API, UI, migration journal, token, wallet, payout, deployment, or spending was enabled.
