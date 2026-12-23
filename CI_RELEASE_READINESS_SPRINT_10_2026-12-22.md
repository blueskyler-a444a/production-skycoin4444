# Sprint 10 — CI reliability and dependency verification

## Changes

- Added pnpm store caching to GitHub Actions, keyed to `pnpm-lock.yaml`.
- Kept the CI install strict with `pnpm install --frozen-lockfile`.
- Added regression tests that protect the CI workflow's pinned package manager, lockfile cache key, frozen install, release tests, application tests, typecheck, and production build steps.
- Included CI workflow regression tests in both release-gate and preflight test commands.

## Verification

- Focused Node regression suite: see Sprint 10 handoff for exact result.
- Dependency audit remains blocked because `openpgp` is declared in `package.json` but absent from the lockfile importer and package resolution data.
- Attempted `corepack pnpm@10.4.1 --version`; package registry DNS lookup failed (`EAI_AGAIN registry.npmjs.org`). No lockfile entry was fabricated.
- A clean install, application build, full typecheck, database rehearsal, and browser E2E remain unverified.

## Release posture

This sprint improves CI reproducibility but does not make the project launch-ready. PGP enrollment and financial features remain disabled pending implementation, testing, and independent review. Staging secrets must be configured outside version control.

## Sprint 11 — first-user journey integrity

- Replaced the routed `/signup` page's simulated registration (which previously redirected to the dashboard without creating an account) with the configured OAuth account entry point.
- Removed the unrelated AI-code-generation panel and its unused empty-code query from the signup page.
- Removed fabricated scarcity, online-user counts, ratings/review counts, earnings claims, guaranteed bonuses, premium-access claims, and unsupported trust guarantees.
- Reframed signup around real product destinations and disclosed that feature availability varies.
- Reworked onboarding around HOPE AI, Sky School, Arcade, Community, and Charity; fixed feature exploration so it navigates to the actual route, and fixed final-step completion to reach the dashboard.
- Improved onboarding layout for mobile widths.
- Added four first-user journey regression tests to release-gate and preflight suites.
- Validation: combined Node regression suite passed 48/48; changed TSX syntax transpilation passed; package.json parsed; ZIP integrity verified.
- Not verified: real OAuth portal round trip, live account creation, browser E2E, full typecheck, or production build. OAuth configuration and a test account are required for end-to-end validation.
