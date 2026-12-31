# Sprint 746: fail closed when HOPE AI history storage is unavailable

## Behavior

HOPE AI conversation-history reads, writes, and deletion now require a configured database handle. If durable storage is unavailable, these operations throw a stable error instead of returning an empty history, a null write result, or apparent deletion success.

This prevents the API from implying that a user's history was saved, loaded, or erased when no database operation could take place.

## Scope and limitations

- This guard does not add a retention period or background purge job.
- It does not erase backups, logs, provider-side data, or browser-local copies.
- A database connection can still fail after the handle is obtained; those query errors continue to propagate.
- No migration or production database change is required.

## Verification

Run `npx vitest run server/hope-ai-history-storage.test.ts`, then `npm run check` and full CI before merge.
