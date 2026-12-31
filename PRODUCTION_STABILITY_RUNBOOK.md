# Production stability verification runbook

This runbook records checks that must pass before a production-readiness claim. It does not enable financial services or change Railway settings.

## Read-only environment checks

For both production and staging, verify:
- Web service and MySQL are online.
- No failed or crashed deployments remain in the current review window.
- No unresolved critical Railway notifications remain.
- The deployed commit matches the intended release commit.
- `ENABLE_FINANCIAL_FEATURES=false` and `ENABLE_PGP_REGISTRATION=false` are explicitly verified by an authorized operator. A variable name alone is not proof of its value.

## Application smoke checks

Run against each environment:

```bash
SMOKE_BASE_URL=https://skycoin4444.com pnpm test:static
SMOKE_BASE_URL=https://skycoin4444.com node scripts/smoke-verify.mjs
```

For staging, replace the base URL with `https://staging.skycoin4444.com`.

The smoke script checks live/ready/health/runtime-config APIs, CSP, secret leakage, homepage, login, marketplace, trading, paper-trading routes, and selected media. Requests have a 12-second timeout; a timeout is a failed check, not evidence that a route is healthy.

## MySQL backup and restore evidence

Current provider-side backup schedules and completed backups must be checked independently for both MySQL services. Before declaring backup readiness:
1. Agree a daily schedule and retention policy.
2. Confirm backups are encrypted and access-controlled.
3. Restore a backup into an isolated disposable database.
4. Compare schema/table counts and run application read-only health checks against the restored copy.
5. Record backup timestamp, restore duration, and verification outcome.

Do not run migrations or restore over the live production database as part of a smoke test.

## Release gates

- Keep financial features and PGP registration disabled until independent review and explicit approval.
- Keep trading simulation-only; no live execution, custody, transfers, deposits, or payouts.
- Do not claim full production readiness until route smoke checks, backup/restore evidence, authentication review, and first-user browser journeys are recorded.
