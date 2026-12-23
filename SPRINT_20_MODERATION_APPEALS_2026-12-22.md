# SKYCOIN4444 — Sprint 20: Moderation appeals and evidence preservation

## Delivered
- Added schema definitions and SQL migration for `moderation_snapshots` and `moderation_appeals`.
- Future moderator removals now lock the post and preserve its original text, media URL, thumbnail URL, author, and visibility inside the same transaction before hiding the post.
- Added an authenticated, author-scoped list of appealable removals. Only the original post author can appeal; only removals with a preserved snapshot are eligible.
- Added one appeal per report, bounded reason text (20–2,000 characters), and duplicate-appeal protection.
- Added admin-only appeal queue and review endpoints.
- Added author-facing appeal submission in Social Feed V2 and admin review controls. Approving an appeal restores the preserved post state; rejecting leaves the post removed. Both decisions record moderator audit events.
- Added six regression tests covering schema/migration, snapshot ordering, author scoping, restoration, authorization, and UI wiring.

## Important compatibility note
Existing posts removed before this migration have no preserved snapshot and cannot be restored from the current moderation log. They are intentionally excluded from the appeal list rather than presenting a false restoration promise. The new SQL migration must be applied before deploying this code.

## Verification
- Focused moderation-appeals tests: 6/6 passed.
- Full release-gate suite: 78/78 passed.
- TypeScript/TSX syntax transpilation: 5/5 files passed (`server/db.ts`, `server/routers.ts`, `drizzle/schema.ts`, `SocialFeedV2.tsx`, `AdvancedAdminPanel.tsx`).
- `package.json` JSON validation passed.
- Full application typecheck/build, browser E2E, and live MySQL migration/transaction tests were not run: project dependencies and staging DB credentials are not available in this environment.
