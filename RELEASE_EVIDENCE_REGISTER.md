# SKYCOIN4444 — Release Evidence Register

**Last updated:** 22 December 2026  
**Rule:** a feature is not launch-ready until an owner can point to dated, reproducible evidence. Update this register after each CI run, review, or deployment.

| Gate | Current status | Evidence required before sign-off | Owner |
|---|---|---|---|
| Dependency install / frozen lockfile | BLOCKED; static release gate confirms `openpgp` is in `package.json` but absent from the reviewed `pnpm-lock.yaml` importer | Reconcile lockfile using pinned pnpm and successful `pnpm install --frozen-lockfile` in clean CI | Engineering |
| TypeScript check | Not run successfully in this environment; dependencies absent | `pnpm check` log tied to commit | Engineering |
| Unit / integration tests | Not run in this environment; dependencies absent | `pnpm test` log and reviewed failures/coverage | Engineering |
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

## Review notes from 22 December 2026

- Runtime available in the working environment: Node.js v22.16.0.
- `node_modules` is absent, so project typecheck, tests, and production build cannot be run here without installing dependencies.
- `node scripts/preflight.mjs` stops because `.env` is not configured. This is expected for a clean package and is not a successful deployment check.
- `ENABLE_FINANCIAL_FEATURES=false` and `PGP_REGISTRATION_ENABLED=false` are the documented safe defaults in `.env.example`.
- The PGP lockfile discrepancy must be resolved in a network-enabled environment before frozen-lockfile CI can be considered reliable.
- The cleaned ZIP is a source handoff, not a deployed or audited release.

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
