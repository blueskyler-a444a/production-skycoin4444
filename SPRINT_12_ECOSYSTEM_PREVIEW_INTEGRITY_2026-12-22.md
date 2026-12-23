# Sprint 12 — Ecosystem Preview Integrity

Date: 2026-12-22

## Scope

Improve trust and clarity in the Sky School and Social Feed first-user experience. This sprint does not claim to implement course delivery, enrollment, rewards, publishing, or persistent social interactions.

## Changes

### Sky School
- Removed hard-coded course popularity counts and star ratings that were not sourced from a live service.
- Removed catalog-level token and XP reward promises.
- Removed the invalid enrollment mutation that submitted `courseId: 0`.
- Replaced fake enrollment success messages in the hacking and AI tracks with working outline-expansion actions.
- Replaced learning-path success toasts with navigation to the first course outline.
- Replaced unsupported active-student, total-hours, token-earning, and blockchain-certificate claims with actual catalog/path counts.
- Added a clear notice that course cards are curriculum outlines and that enrollment, lesson delivery, certificates, and rewards are not connected from this page.
- Reworded trading-bot learning content to avoid income claims and clarified ethical hacking use.

### Social Feed
- Added a visible preview notice explaining that posts, creator profiles, trends, and engagement counts are sample data.
- Disclosed that likes, bookmarks, comments, and new posts are local demonstrations, not published or saved to an account.

### Regression protection
- Added `scripts/ecosystem-preview-integrity.test.mjs` with checks for unsupported course metrics/rewards, fake enrollment, and social preview disclosure.
- Added the new suite to both `release:gate:test` and `preflight:test`.

## Verification

- Focused regression suite: 51/51 tests passed.
- TypeScript transpilation syntax checks: SkySchool.tsx PASS; SocialFeedV2.tsx PASS.
- package.json JSON parse: PASS.
- Full application typecheck/build, browser E2E, and live DB checks remain unverified because project dependencies and a configured staging environment are not available in this working tree.

## Remaining work

- Connect Sky School catalog cards to canonical published course IDs from `skySchool.getCourses` before enabling real enrollment.
- Complete lesson content, progress persistence, certificate issuance, and rewards only after server-side verification and abuse controls exist.
- Replace Social Feed preview state with authenticated server-backed post/comment/like/bookmark APIs and moderation before describing it as live.
