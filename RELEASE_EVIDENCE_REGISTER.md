# SKYCOIN4444 — Release Evidence Register

**Last updated:** 23 December 2026  
**Rule:** a feature is not launch-ready until an owner can point to dated, reproducible evidence. Update this register after each CI run, review, or deployment.

| Gate | Current status | Evidence required before sign-off | Owner |
|---|---|---|---|
| Dependency install / frozen lockfile | PASS in GitHub Actions run `51329400397` for commit `bb44d330d631162cd96191248c7f5a40d0c34207`; dependency audit and frozen-lockfile install passed | Reconcile lockfile using pinned pnpm and successful `pnpm install --frozen-lockfile` in clean CI | Engineering |
| TypeScript check | NOT VERIFIED; skipped after release-regression failure in run `51329400397` | `pnpm check` log tied to commit | Engineering |
| Unit / integration tests | FAIL in run `51329400397`: 126/127 release regression tests passed; `scripts/ci-workflow.test.mjs` failed to parse due to invalid regex flags. Later application tests were skipped | `pnpm test` log and reviewed failures/coverage | Engineering |
| Production build | Not run in this environment; dependencies absent | `pnpm build` artifact and build log | Engineering |
| Environment preflight | Blocked because `.env` is not configured | Staging secret configuration and successful preflight; never commit `.env` | Operations |
| Authentication / OAuth | Provider-specific configuration required | Successful staging registration, login, callback, logout, session expiry, CSRF/origin tests | Engineering / Operations |
| PGP enrollment | Disabled by default; development-only | Proof-of-possession registration, local browser signing, key revocation/rotation/recovery design, concurrency tests, independent review | Security |
| HOPE AI | Provider and operational readiness not verified | Safety evaluation, rate/budget limits, cost telemetry, provider disclosures, kill-switch test | AI / Engineering |
| Social and language safety | Not verified for public scale | Report/block/moderation flows, abuse tests, escalation owner, retention and privacy review | Trust & Safety |
| Database migrations | Not verified against a clean staging database | Migration run log, backup, restore drill, schema compatibility check | Operations |
| Payments / token / wallet | Disabled by default | Legal approval, provider sandbox evidence, threat model, independent audit, incident procedures; otherwise remain disabled | Legal / Security |
| Privacy / legal | Not verified | Counsel-reviewed privacy notice, terms, community standards, retention/deletion and support process | Legal / Operations |
| Production infrastructure | Not deployed/verified in this package | Infrastructure diagram, TLS, secret manager, monitoring, alerts, restore test, incident runbook | Operations |
| Accessibility / browser QA | Not verified | Keyboard, screen-reader, mobile, browser matrix, and critical journey results | Product / QA |

## Review notes from 23 December 2026

- GitHub Actions run `51329400397` confirms dependency metadata verification, dependency audit, and frozen-lockfile installation pass on commit `bb44d330d631162cd96191248c7f5a40d0c34207`.
- The release regression command ran 127 tests: 126 passed and one test file failed to parse because of invalid regular-expression flags in `scripts/ci-workflow.test.mjs`.
- Full static suite, application tests, TypeScript check, lint, and production build were skipped after that failure.
- Staging `.env` and provider credentials remain unconfigured; no staging connectivity or production deployment is established.
- `ENABLE_FINANCIAL_FEATURES=false` and `PGP_REGISTRATION_ENABLED=false` remain required safe defaults.
- The source repository is not a deployed or audited release.

## Sign-off policy

A release manager should record the commit hash, environment, test report links, reviewer, date, and explicit pass/fail decision for every blocking gate. A blank cell or missing artifact means **not verified**, not passed.


## Additional release-candidate work

- Added `scripts/release-gate.mjs` and `pnpm release:gate` to fail closed on missing/placeholder staging configuration, weak JWT secret length, non-HTTPS OAuth endpoints, and premature PGP/financial feature enablement. The script does not test service connectivity or certify the application.
- Added `RELEASE_CANDIDATE_PLAN.md` with ordered engineering, security, operations, legal, independent assurance, and controlled-launch gates.
- The package was not dependency-installed in this review; do not infer a passing build or test run.

## Additional verification — 22 December 2026

- Release-gate script syntax: PASS (`node --check`).
- Release-gate regression tests: PASS (4/4 using Node's built-in test runner).
- Live package gate: BLOCKED as expected on missing `openpgp` lockfile importer entry and missing staging `.env`.
- The pinned pnpm manager could not be fetched because registry DNS/network access was unavailable. No dependency lock data was guessed or fabricated.
- These checks validate the release gate itself only; they do not establish application build, typecheck, full test, deployment, security, legal, or production readiness.
