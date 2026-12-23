# SKYCOIN4444 — Sprint 53: Railway staging readiness, monitoring, and checklist polish

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after Sprint 52. Financial features and PGP registration stayed disabled. Railway was inspected read-only. No Railway deploy, live DNS change, public go-live, or pull-request update was made.

## Goal
Prepare the repository for a later Railway staging deploy without deploying it, tighten monitoring templates, and close the highest-value remaining checklist items that do not require going live.

## Railway staging inspection
Read-only Railway inspection found:

- Project `skycoin4444` with a `staging` environment
- MySQL 9 running with a 500 MB volume
- Web service `skycoin4444-web` with no deployment yet
- Custom domain `staging.skycoin4444.com` already attached on port 3000
- Current Railway builder still RAILPACK until this repository's `railway.toml` is used
- Present variables: `NODE_ENV`, `PORT`, `PUBLIC_URL`, `CANONICAL_ORIGIN`, `DATABASE_URL`, `ENABLE_FINANCIAL_FEATURES`, `ENABLE_PGP_REGISTRATION`
- Missing before a real deploy: `JWT_SECRET`, `TRUST_PROXY=1`, and preferably `PGP_REGISTRATION_ENABLED=false`
- No Redis plugin is provisioned

Secret values were not copied into the repository or this report.

## Startup, image, and env hardening
- `railway.toml` now uses the Dockerfile builder, `node dist/index.js`, `/api/ready`, a 60s healthcheck timeout, and `ON_FAILURE` restarts.
- `/api/ready` is the deploy healthcheck because it returns 503 when MySQL is unreachable. `/api/live` stays process-only for external monitors. `/api/health` remains the honest status payload and can still return HTTP 200 while reporting `degraded`.
- Production listen remains `0.0.0.0` plus `PORT`. Shutdown now closes idle connections on `SIGTERM`/`SIGINT` and fails closed if listen fails.
- The production image copies `drizzle/` and can run `node dist/migrate.js` without `drizzle-kit`.
- `scripts/check-prod-env.mjs` accepts Railway MySQL URLs, treats Redis as optional, understands `ENABLE_PGP_REGISTRATION`, rejects unresolved `${{MySQL.MYSQL_URL}}` references, and can list required secret names without printing values.
- `.env.railway.staging.example` documents the staging variable set. Filled secrets stay untracked.

## MySQL 9 and first boot
- Drizzle remains on the `mysql` dialect with `mysql2`, which supports MySQL 9 and `caching_sha2_password`.
- Journaled migrations through `0012_schema_extended_tables` use InnoDB-compatible tables.
- Local rehearsal: `node dist/migrate.js` applied cleanly against MariaDB, then `pnpm db:verify` passed with 168 schema tables and 175 live tables.
- Railway MySQL 9 first boot, `db:verify` against Railway, and rollback were documented in `GO_LIVE_RUNBOOK.md` and were not executed on Railway.

## Monitoring
- `deploy/monitoring/` now includes HTTPS blackbox modules, 30s live/ready probes, 60s health probes, latency and TLS-expiry alerts, and a wiring README.
- `promtool` and blackbox_exporter are not installed in this environment, so the templates were validated statically rather than by a live Prometheus scrape.
- No external monitor is connected.

## Accessibility and dependency polish
- Viewport zoom is no longer capped, the skip link sits above the header, Explore search is labeled, mega-menu buttons expose `aria-expanded`, and Escape closes the Explore drawer.
- Header Explore, Google, and Sign In controls are single tab stops instead of nested link/button pairs.
- Compact theme buttons now expose `Dark theme`, `Light theme`, and `Cyber theme` labels plus `aria-pressed`.
- Desktop and 390px checks reported zero CSP console violations and zero horizontal overflow.
- `@solana/web3.js>jayson` was overridden to `5.1.0`, which dropped `stream-json` from the tree. `pnpm audit` now reports 1 moderate finding.
- The remaining finding is `cron-parser@4.9.0` under `bullmq@5.79.0`. cron-parser 4.x is end-of-life; the patched line is 5.10.1+, and BullMQ 5 still depends on the 4.x API. A BullMQ 6 upgrade is a major change and was not applied.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 203/203 with the live server |
| `pnpm release:gate:test` | 124/124 |
| `pnpm build` | pass |
| Live HTTP security / E2E | pass against `http://127.0.0.1:3000` |
| `caddy validate` | pass for production and staging |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| Runtime migrator `node dist/migrate.js` | pass against local MariaDB |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow | pass on desktop and 390px |

`/api/health` remained ok, `/api/live` returned live, `/api/ready` returned ready, database healthy, `financialFeaturesEnabled=false`, and `pgpRegistrationEnabled=false`.

## Locally rehearsed vs template/unverified
- Rehearsed locally: MariaDB migrate/verify, runtime migrator, live HTTP, Caddy syntax, and browser CSP/overflow/a11y checks.
- Read-only Railway inspection: project, MySQL 9 service, undeployed web service, domain attachment, and variable names.
- Template or unverified: Railway web deploy, Railway MySQL 9 migrate/`db:verify`, `staging.skycoin4444.com` HTTPS, Prometheus/blackbox scrape, and connected alerting.

## Limitations
- Railway staging is provisioned but not deployed.
- `JWT_SECRET` and `TRUST_PROXY=1` still need to be set on the Railway service before a deploy.
- Independent review, connected monitoring, OAuth/object-storage configuration, leftover simulated modules, and live domain go-live remain open.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 54 recommendations
1. After the operator confirms deploy, set the missing Railway variables, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor.
3. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
