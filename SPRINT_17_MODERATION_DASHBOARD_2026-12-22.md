# Sprint 17 — Persistent moderation dashboard

## Delivered
- Replaced the moderation tab's fabricated report cards with the admin-only `contentReportQueue` query.
- Added status filtering, manual refresh, loading/error/empty states, and review feedback.
- Connected approve, dismiss, and remove actions to the persistent review mutation.
- Made report review transactional and serialized with a row lock so two moderators cannot both process the same pending report.
- A remove action now hides the reported post (`visibility=private`), replaces its text, clears its media URL, updates the report, and writes a moderator audit record in the same database transaction.
- Kept user management and platform settings clearly identified as preview/unconnected; this sprint does not pretend those controls work.

## Verification
- Focused social reporting tests: 7/7 passed.
- Full release-gate/preflight Node regression suite: 66/66 passed.
- Full TypeScript build, live MySQL transaction test, browser test, and staging migration were not run because this package has no installed `node_modules` or staging database configuration.

## Remaining risks
- User blocking and restoration/appeal workflows are not implemented.
- Existing admin user-management rows and platform settings remain preview-only.
- Moderator role authorization is governed by the existing `adminProcedure`; no separate moderator policy was introduced.
