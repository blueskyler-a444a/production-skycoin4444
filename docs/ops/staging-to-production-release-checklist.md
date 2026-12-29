# Staging to production release checklist

Staging project: `29553bc3-3c0a-4da8-a820-394ba2fc0733` (`skycoin4444`, environment `staging`).  
Production project: `ea0243f1-35e3-4494-a3cc-c75cfa0b8f60` (`skycoin4444-production`).

The live database is **MySQL 9**, not Postgres. Do not run Postgres migrations against these environments.

## Before promoting

1. Confirm GitHub CI `verify` is green on the candidate commit.
2. Confirm `ENABLE_FINANCIAL_FEATURES=false` on staging and production. As of 2026-12-29 both live `/api/health` responses reported `financialFeaturesEnabled: true`. That must be corrected by the owner before a public financial launch.
3. Confirm wallet / SKY444T / swap / stake screens stay labeled experimental.
4. Apply migrations on staging (`pnpm db:migrate` or `node dist/migrate.js`) and check `/healthz`.
5. Run the smoke journeys: email or PGP login, guest Blackjack/Roulette/Crash, shop cart, feed composer, HOPE guest trial, `/admin-orders` gated.
6. Take a logical backup with `pnpm db:backup` after `S3_*` is configured. Railway volume backups were **not** enabled on 2026-12-29 (0 backups, no schedule).
7. Confirm staging `/api/ready` and `/healthz`.

## Promote

1. Merge only after CI is green. Do not skip typecheck, lint, or build.
2. Let Railway deploy `main` to staging first. Wait for deployment `SUCCESS`.
3. Repeat smoke checks on `https://staging.skycoin4444.com`.
4. Deploy the same commit to production.
5. Check `https://skycoin4444.com/api/ready`, `/healthz`, `/api/auth/status`.

## Failed deploy recovery

1. Railway keeps the previous successful deployment. Use **Rollback** on the failed web service if the new deployment is `FAILED` or `CRASHED`.
2. Do not roll the database backward unless a migration is proven incompatible. Prefer a forward fix.
3. After rollback, confirm `/api/ready` and one login path.
4. Recent production and staging deploys on 2026-12-29 were `SUCCESS` or `REMOVED` after replacement. A live failed-deploy rollback drill was **not** executed in this review.

## Backups

- Nightly job: `scripts/nightly-mysql-backup.sh` (`pnpm db:backup`). Uploads to `S3_BUCKET` when `S3_*` is set.
- Local restore drill: `pnpm db:backup-drill`.
- Railway volume backups require a plan that includes them. Do not upgrade the paid plan from this checklist.
