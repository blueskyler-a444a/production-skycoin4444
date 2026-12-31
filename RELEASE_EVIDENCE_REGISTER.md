# SKYCOIN4444 — Release Evidence Register

**Last updated:** 29 December 2026  
**Rule:** a feature is not launch-ready until an owner can point to dated, reproducible evidence. Historical rows below are retained and marked resolved only with current evidence.

Current source of truth for this date: `docs/audit/release-status-2026-12-29.md` and `docs/audit/2026-12-29-technical-audit.md`.

| Gate | Current status | Evidence required before sign-off | Owner |
|---|---|---|---|
| Dependency install / frozen lockfile | PASS on `7096bd6`, CI run [52461127350](https://github.com/blueskyler-a444a/production-skycoin4444/actions/runs/52461127350) | Reconcile lockfile using pinned pnpm and successful `pnpm install --frozen-lockfile` in clean CI | Engineering |
| TypeScript check | PASS in the same CI run (`pnpm check`) | `pnpm check` log tied to commit | Engineering |
| Unit / integration tests | PASS in the same CI run: Vitest 4769/4769; release-gate 346 tests, 315 pass, 31 skipped; static 499 tests, 451 pass, 48 skipped | `pnpm test` log and reviewed failures/coverage | Engineering |
| Production build | PASS in the same CI run (`pnpm build` and `pnpm bundle:budget`) | `pnpm build` artifact and build log | Engineering |
| Environment preflight | Live hosts are deployed. Staging email login is off. Financial flag is currently true on live `/api/health`. | Staging secret configuration and successful preflight; never commit `.env` | Operations |
| Authentication | Production offers email and PGP. Staging offers PGP only. Legacy OAuth routes return 410. | Successful staging registration, login, logout, session expiry, CSRF/origin tests | Engineering / Operations |
| PGP enrollment | Live `pgpRegistrationEnabled=true`. Signed-challenge register/login passed locally on 29 December 2026. Independent review is still outstanding. | Proof-of-possession registration, local browser signing, key revocation/rotation/recovery design, concurrency tests, independent review | Security |
| HOPE AI | Guest trial and live chat UI exist. Provider cost telemetry on production is not re-measured in this register. | Safety evaluation, rate/budget limits, cost telemetry, provider disclosures, kill-switch test | AI / Engineering |
| Social and language safety | Not verified for public scale | Report/block/moderation flows, abuse tests, escalation owner, retention and privacy review | Trust & Safety |
| Database migrations | PASS locally from zero on MariaDB; CI applies MariaDB migrations. Live DB is MySQL 9, not Postgres. | Migration run log, backup, restore drill, schema compatibility check | Operations |
| Backups | Local restore drill passed. Railway MySQL backups: none configured on 29 December 2026. | Scheduled backup and restore evidence | Operations |
| Payments / token / wallet | Code defaults remain fail-closed, but live `/api/health` reported `financialFeaturesEnabled: true` on staging and production. | Legal approval, provider sandbox evidence, threat model, independent audit, incident procedures; otherwise remain disabled | Legal / Security |
| Privacy / legal | Not verified | Counsel-reviewed privacy notice, terms, community standards, retention/deletion and support process | Legal / Operations |
| Production infrastructure | Deployed on Railway. TLS hosts respond. Backups and financial-flag hygiene are incomplete. | Infrastructure diagram, TLS, secret manager, monitoring, alerts, restore test, incident runbook | Operations |
| Accessibility / browser QA | Not fully verified. Playwright smoke is added on the foundation branch. | Keyboard, screen-reader, mobile, browser matrix, and critical journey results | Product / QA |
| Secret scanning | gitleaks added on the foundation branch. Owner rotation of previously exposed credentials is still required. | Clean full-history scan plus rotation record | Security |

## Historical notes (December 22–23, 2026) — superseded

- Run `51329400397` on `bb44d330d631162cd96191248c7f5a40d0c34207` recorded 126/127 release-regression tests and a parse failure in `scripts/ci-workflow.test.mjs`. That result is historical.
- On 29 December 2026, CI run 52461127350 ran the full gate, typecheck, lint, and build successfully. The 126/127 count is no longer current.
- December 23 notes that staging was undeployed are obsolete: staging and production now serve `https://staging.skycoin4444.com` and `https://skycoin4444.com`.

## Sign-off policy

A release manager should record the commit hash, environment, test report links, reviewer, date, and explicit pass/fail decision for every blocking gate. A blank cell or missing artifact means **not verified**, not passed.


## 31 December 2026 — SKYCOIN4444-SERVER-8 bundle catalog remediation

- **Code status:** remediation committed on branch `fix/SKYCOIN4444-SERVER-8-bundle-catalog`; pending review and merge.
- **Finding:** the main-branch `shared/shop-bundles.ts` references ten legacy `DS-*` SKUs that are absent from `shared/dhgate-shop-imports.ts`, including `DS-BAG-LAPTOP`. The current imported catalog is the source used by `getDropshipProduct`.
- **Change:** bundle definitions with any unknown SKU are excluded from the public `SHOP_BUNDLES` export. A diagnostic `SHOP_BUNDLE_CATALOG_ISSUES` export retains bundle IDs and missing SKUs for remediation. Quote paths remain fail-closed.
- **Regression test:** `scripts/sprint422-bundle-sku-regression.test.mjs` checks exposed bundle SKU integrity, diagnostics, and the reported missing laptop-bag SKU.
- **Verification:** not yet run locally or in CI. Required: `pnpm install --frozen-lockfile && pnpm check && pnpm test:static` (including the new test), followed by `pnpm build`.
- **Deployment:** not verified. No Render service was returned by the connected Render workspace listing, so no deploy or live health check was possible.
- **Sentry:** `SKYCOIN4444-SERVER-8` is not marked resolved. No Sentry connection is available in this session, and the issue must only be resolved after the exact production commit is deployed and its health check passes.
- **Production flags:** no environment settings were changed. Keep `ENABLE_FINANCIAL_FEATURES=false`, `PGP_REGISTRATION_ENABLED=false`, and `ENABLE_PGP_REGISTRATION=false` in the production service configuration.
