# SKYCOIN4444 — Release Readiness Update

**Snapshot:** 2026-12-22  
**Status:** Release candidate / not approved for public production launch

## Work completed in this pass

- Strengthened the dependency-lockfile gate: each direct dependency must exist in the pnpm importer and its recorded specifier must exactly match `package.json`.
- Strengthened environment preflight: validates required values, minimum JWT secret length, HTTPS OAuth endpoints, supported MySQL URL, and keeps PGP enrollment and financial features disabled.
- Added shared `.env` parsing for exported assignments, quoted values, and inline comments; hardened URL parsing against malformed percent-encoding and encoded placeholder passwords.
- Removed the conflicting `pnpm` application devDependency so the `packageManager` field is the single version pin for the package-manager CLI.
- Hardened PGP login challenge consumption by rechecking expiry after signature verification, using a fresh timestamp for the atomic one-time consume.
- Added regression tests for environment parsing, URL validation, PGP expiry ordering, dependency range drift, missing dependencies, unsafe feature flags, weak secrets, insecure OAuth URLs, and missing environment configuration.
- Kept release documentation explicit that static checks do not establish service connectivity, security, compliance, or production readiness.

## Verified in this pass

- `node --check` for all changed `.mjs` scripts — passed.
- `node --test scripts/env-utils.test.mjs scripts/pgp-expiry-guard.test.mjs scripts/release-gate.test.mjs scripts/preflight.test.mjs` — 14 tests passed.
- Real project release gate — correctly blocked (see blockers below).

## Current hard blockers

1. `openpgp` is imported by `server/_core/pgp-auth.ts` and declared in `package.json`, but its importer entry is absent from `pnpm-lock.yaml`. This must be resolved using the pinned package manager with registry access; no fabricated lock entry was added.
2. No deployment `.env` is present. Staging secrets and OAuth application values must be provisioned in the deployment secret manager and not committed to source control.
3. Full dependency installation, production build, TypeScript check, complete Vitest suite, database migration rehearsal, and browser end-to-end testing have not been run in this environment.
4. PGP registration remains disabled. The browser-side local signing and reviewed proof-of-possession enrollment flow must be completed before enabling it. The login expiry fix has only a source-level regression guard; database-backed concurrency and cryptographic review are still required.
5. Financial features remain disabled pending legal, security, operational, and provider approval.
6. Independent application/cryptography security review and incident-response/backup verification remain outstanding.

## Next execution sequence

1. Restore registry access and run the pinned pnpm version; add `openpgp` through the package manager and reconcile all lockfile drift, then repeat a clean frozen install.
2. Run `pnpm check`, `pnpm test`, `pnpm build`, and both preflight/release-gate test suites; fix all failures rather than suppressing them.
3. Provision isolated staging services and secrets; run migrations against a disposable database and verify backup restoration.
4. Complete browser E2E for registration, login, first-user onboarding, HOPE AI, Sky School, community, logout, and account recovery.
5. Commission independent security/privacy/legal reviews; publish only evidence-backed claims.
6. Approve a limited non-financial beta only after all relevant gates pass. Keep money movement, token sales, staking, payouts, and rewards disabled until separately approved.

## Release decision

**Do not deploy this artifact as a public production financial product.** It is suitable for continued engineering and controlled staging preparation only. A passing static gate is necessary but not sufficient for launch.
