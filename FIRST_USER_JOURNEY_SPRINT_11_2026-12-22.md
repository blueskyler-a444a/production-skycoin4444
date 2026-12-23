# First-user journey — Sprint 11 (2026-12-22)

## Changes

- Replaced the routed `/signup` page's simulated registration (which redirected to the dashboard without creating an account) with the configured OAuth sign-in/account-creation entry point.
- Removed the unrelated AI-code-generation panel and its empty-code query from the signup screen.
- Removed fabricated scarcity, online-user counts, ratings/review counts, earnings claims, guaranteed bonuses, premium-access claims, and unsupported trust guarantees.
- Reframed the page around actual discoverable areas and disclosed that feature availability varies.
- Reworked the onboarding tour to focus on HOPE AI, Sky School, Arcade, Community, and Charity.
- Fixed the previously inert “Explore this area” behavior so it navigates to the configured feature route.
- Fixed final tour completion so it records the final step and navigates to the dashboard.
- Improved tour layout for narrow screens.
- Added four regression tests to release-gate and preflight test commands.

## Verification

- Focused first-user journey tests: 4/4 passed.
- Existing release/preflight Node regression suite: pending final run.
- TSX syntax transpilation: pending final run.
- Full dependency installation, app build, typecheck, live OAuth round trip, and browser E2E remain unverified. OAuth portal configuration and a real test account are required to validate account creation end-to-end.

## Product truth

The routed signup page now uses the existing OAuth portal. The legacy `SignUpFlow.tsx` component remains in the repository but is not the route used by `/signup`; it should be removed or reconciled in a later cleanup after checking for external imports.
