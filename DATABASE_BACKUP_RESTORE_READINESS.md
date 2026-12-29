# Sprint 112 — MySQL backup and restore safety

## Live Railway findings (2026-12-29)

Read-only inventory found the following for both the production and staging MySQL services:
- Engine: MySQL, standalone.
- Point-in-time recovery: disabled.
- Automatic volume backup schedules: none.
- Existing volume backups: none.

The production and staging web/database services are online, but online status is not backup readiness.

A Railway sandbox dry run was attempted for the production web + MySQL services. Railway reported that the MySQL volume could not be forked into the sandbox and would start with an empty database (data: empty, reason: unsupported). Therefore, that sandbox cannot be used as evidence of a restore test.

## Safe restore-drill script

The previous logical restore drills used the source database connection for both backup and restore and could drop a predictable restore schema. Sprint 112 replaces that flow with scripts/mysql-backup-restore-drill.py.

The new drill:
- Requires a separate RESTORE_DATABASE_URL.
- Requires the explicit disposable-target sentinel RESTORE_TARGET_CONFIRM=skycoin4444-disposable.
- Rejects an identical source and target schema.
- Uses a randomly named temporary schema on the restore target.
- Drops only the temporary schema it created, including on restore/test failure.
- Does not put database passwords in process arguments; the MySQL client receives them through MYSQL_PWD.
- Verifies table counts and the expected core identity/notification tables.
- In encrypted mode, verifies the ciphertext differs from plaintext and that decryption reproduces the original dump checksum before importing.

Example (run only from a trusted machine with network access to both database endpoints):

```bash
DATABASE_URL='mysql://.../source_db' \
RESTORE_DATABASE_URL='mysql://.../disposable_restore_server/restore_admin_db' \
RESTORE_TARGET_CONFIRM=skycoin4444-disposable \
pnpm db:backup-drill
```

Encrypted drill:

```bash
DATABASE_URL='mysql://.../source_db' \
RESTORE_DATABASE_URL='mysql://.../disposable_restore_server/restore_admin_db' \
RESTORE_TARGET_CONFIRM=skycoin4444-disposable \
pnpm db:encrypted-backup-drill
```

Do not point RESTORE_DATABASE_URL at the production schema. Use a separate disposable restore instance and a user permitted to create/drop schemas there. The scripts do not configure Railway volume backups or PITR.

## Remaining infrastructure action

Railway automatic volume backups are a Pro feature. No schedule or manual backup was created during this sprint because that changes infrastructure and may consume plan backup quota. A daily schedule and an initial manual backup should be approved and enabled for production and staging, followed by a restore into an isolated target. MySQL PITR is a separate setting and requires explicit approval before enabling.

## Release gate

Do not call backup readiness complete until:
1. An automatic backup schedule is visible for each required environment.
2. At least one completed backup is listed and its timestamp/retention are recorded.
3. A restore is performed into a separate target.
4. The restored schema passes table-count and required-table checks.
5. The app's read-only health checks pass against the restored target.
6. Recovery time and any missing data window are recorded.
