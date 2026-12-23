# Database migration and backup guidance

## Before any migration
1. Take a full logical backup (`mysqldump` / `mariadb-dump`) of the production/staging database.
2. Test the backup by restoring it to a separate instance.
3. Run migrations against a staging copy first.
4. Keep `ENABLE_FINANCIAL_FEATURES=false`.

## Running migrations
- Use Drizzle: `pnpm db:migrate` after reviewing generated SQL.
- Prefer additive changes. Avoid destructive drops without a rollback plan.
- Schema lives in `drizzle/schema.ts` and `drizzle/schema-extended.ts`; migration history is in `drizzle/`.
- Multi-statement migrations must include Drizzle `--> statement-breakpoint` markers so mysql2 can apply them.

## Verification scripts
These require a live MySQL/MariaDB instance and `DATABASE_URL`:

```bash
export DATABASE_URL='mysql://USER:PASSWORD@127.0.0.1:3306/skycoin4444'
pnpm db:verify
pnpm db:backup-drill
```

- `scripts/db-verify.sh` applies migrations and checks that every `drizzle/schema.ts` and `drizzle/schema-extended.ts` table exists.
- `scripts/db-backup-restore-drill.sh` dumps the source database, restores it into a disposable copy, compares table counts, then drops the copy.

Docker is optional. If Docker is unavailable, a local MariaDB/MySQL server is sufficient.

## After migration
- Verify critical tables: users, posts, user_blocks, direct_messages, content_reports, moderation_appeals, sky_school_courses, charity_campaigns.
- Check `/api/health` for database status.
- Monitor error logs for constraint or query failures.

## Backup schedule recommendation
- Daily full backups + point-in-time recovery if the provider supports it.
- Retain at least 7–30 days depending on risk tolerance.
- Store backups encrypted and access-controlled.

## Restore drill
Perform a restore drill at least quarterly and document the time-to-recover.

## Honest remaining gaps
- `drizzle/schema-extended.ts` tables are journaled as `0012_schema_extended_tables`. Supplier workflow tables and product review columns are journaled as `0013_marketplace_supplier_workflow` and `0014_supplier_product_submissions`. `0014` includes Drizzle `--> statement-breakpoint` markers so a fresh migrate can apply the three SQL statements. Staging that already applied `0014` skips it by journal timestamp. All of these are covered by `pnpm db:verify`.
- Production backup encryption, off-host retention, and provider PITR are operator responsibilities and are not configured in this repository. See `GO_LIVE_RUNBOOK.md` for the encrypted dump procedure.
