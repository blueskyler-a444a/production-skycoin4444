# Database migration and backup guidance (Sprint 47)

## Before any migration
1. Take a full logical backup (`mysqldump` or equivalent) of the production/staging database.
2. Test the backup by restoring it to a separate instance.
3. Run migrations against a staging copy first.
4. Keep `ENABLE_FINANCIAL_FEATURES=false`.

## Running migrations
- Use Drizzle: `pnpm db:migrate` (or `drizzle-kit migrate`) after reviewing generated SQL.
- Prefer additive changes. Avoid destructive drops without a rollback plan.
- Schema lives in `drizzle/schema.ts`; migration history is in `drizzle/`.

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
