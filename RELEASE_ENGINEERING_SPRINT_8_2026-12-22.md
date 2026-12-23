# Release Engineering & PGP Safety — Sprint 8

Date: 2026-12-22

## Delivered

- PGP public registration now returns HTTP 503 unconditionally. The previous environment-variable switch could expose a registration flow that accepted a public key without proving possession of its private key. No configuration flag can bypass the guard.
- Added regression tests for the unconditional registration block and its documented security rationale.
- Restored a safe `.env.example` template with required app/OAuth/database keys and disabled-by-default PGP and financial features. It contains placeholders only, not deployment secrets.
- Added the new PGP registration regression test to both release-gate and preflight test scripts.

## Verification

- Focused Node regression suite: 37/37 passed.
- `package.json` parses as valid JSON.
- Static release gate executes and reports three real blockers: `openpgp` is missing from the pnpm lockfile importer; `.env` is not configured; and before this sprint the `.env.example` template was missing (now restored; rerun after packaging to verify this blocker is gone).
- Full dependency install, app build, complete TypeScript check, database migration rehearsal, browser E2E, and independent security review remain unverified.

## Important outstanding items

- Do not fabricate a pnpm lockfile entry. Regenerate the lockfile with the pinned pnpm version in an environment with registry access, then verify with `pnpm install --frozen-lockfile`.
- Create `.env` from the template and configure staging secrets outside source control.
- PGP registration remains disabled pending registration proof-of-possession, browser signing, recovery/key rotation, CSRF/origin review, concurrency integration tests, and independent review.
- Financial features and live donation settlement remain disabled.

## Release posture

This sprint improves the safety boundary and release template; it does not certify the product as production-ready.
