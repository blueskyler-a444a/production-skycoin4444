# Sprint 16 — Persistent moderation queue (2026-12-22)

- Added an admin-only `admin.contentReportQueue` query backed by the existing `content_reports` table, with status filtering and a hard 100-row maximum.
- Added an admin-only `admin.reviewContentReport` mutation. Reviews record the moderator ID and review timestamp and transition reports to `reviewed`, `actioned`, or `dismissed`.
- Rejects missing reports and reports already reviewed; database-unavailable paths return an explicit failure.
- Added regression checks for protected routing, bounded queue reads, persistent review metadata, and status transitions.

## Scope and limitations

- `approve` records that the report was reviewed; it does not independently modify post visibility. `remove` currently records an `actioned` report but does not delete/hide the post. A separate, verified content takedown workflow is required before claiming automatic removal.
- This sprint does not implement user blocking. The existing `user_mutes` table is not equivalent to a durable block relationship and must not be repurposed.
- Live database migration/integration, UI wiring for the admin queue, full app build/typecheck, and browser E2E remain outstanding.
