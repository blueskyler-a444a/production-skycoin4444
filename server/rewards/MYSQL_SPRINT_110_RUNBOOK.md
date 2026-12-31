# Sprint 110 — Disposable MySQL schema validation

## Status
The harness is implemented, but no MySQL connection or schema execution is claimed until the test is run by a developer against a disposable local database.

## Safety guard
The integration test reads only `REWARDS_TEST_DATABASE_URL`. It refuses non-loopback hosts and database names that do not begin with `skycoin_rewards_test_`. The target database must be empty of the three rewards tables. It does not drop databases or tables; discard the disposable database after the run.

## Run
Create a new, empty local MySQL database with a name such as `skycoin_rewards_test_sprint110`, then run:

```bash
REWARDS_TEST_DATABASE_URL='mysql://USER:PASSWORD@127.0.0.1:3306/skycoin_rewards_test_sprint110' pnpm test:rewards:mysql
```

Do not put credentials in shell history on shared machines. Prefer a temporary environment file excluded from Git or an interactive secret manager. Never use a staging or production URL.

## What the test checks
- Captures `SELECT VERSION()` in test output.
- Requires the rewards tables to be absent before applying the DDL.
- Executes the six DDL statements in order.
- Inspects all three tables using `SHOW CREATE TABLE`.
- Confirms required unique and primary indexes exist.

## Limitations
- This first integration gate does not yet test concurrent transactions, rollback, CHECK enforcement, or rerun/idempotency behavior.
- The SQL contains standalone index creation statements and is not safe for blind reruns.
- A successful local run is not production approval. Record the exact server version and output in the PR before proceeding.
