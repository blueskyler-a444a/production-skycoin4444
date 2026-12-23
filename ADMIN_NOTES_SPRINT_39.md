# Administration notes (Sprint 39)

- Added `moderation.operationalStatus` admin procedure that reports database reachability, financial feature flag, and PGP registration status (always false).
- Existing moderation logs, audit, queue, and ban procedures remain.
- No secrets are returned.
- Follow-ups: richer dashboards, role-based permission matrix, and external monitoring hooks.
