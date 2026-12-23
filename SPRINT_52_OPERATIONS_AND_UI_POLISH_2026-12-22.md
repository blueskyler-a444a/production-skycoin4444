# SKYCOIN4444 — Sprint 52: Header refinement, encrypted backup, monitoring, and core journey tests

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` after the Sprint 51 deployment-readiness commit. Financial features and PGP registration stayed disabled. No public deploy and no live DNS change were made.

## Goal
Declutter the public chrome, polish secondary pages, and add operational drills and journey tests that can run without going live.

## Header and secondary pages
- The desktop header is now a single 56px row. The Quick Launch strip and the global market-data strip are gone from ordinary pages.
- Former Quick Launch destinations live in an expandable Explore drawer. The Explore button still opens `/explore`.
- The market-data disclaimer appears only on crypto/market pages such as `/wallet`.
- About, Governance, Profile, Messages, and System Status received tighter mobile spacing, wrapping headers, and consistent empty-state cards.
- Desktop and 390px checks on `/`, `/about`, `/governance`, `/profile`, `/messages`, `/system-status`, and `/wallet` reported zero CSP console violations and zero horizontal overflow. Founder images on Home still 503 until object storage is configured.

## Operational tooling
- `scripts/encrypted-backup-drill.sh` dumps the source MariaDB database, encrypts it with AES-256-GCM, verifies checksums, decrypts, restores into a disposable database, then drops only that disposable copy. The live drill restored 175/175 tables.
- OpenSSL 3 `enc` on this toolchain does not support AES-GCM, so the drill uses Node's OpenSSL-backed `aes-256-gcm` helper.
- `scripts/check-prod-env.mjs` validates `DATABASE_URL`, `REDIS_URL`, a 48+ character `JWT_SECRET`, matching `PUBLIC_URL` / `CANONICAL_ORIGIN`, non-default passwords, and closed financial/PGP gates. Staging and production origins cannot be mixed.
- `scripts/generate-secret.sh` prints a new secret and writes nothing to git.
- `/api/live` and `/api/ready` separate process liveness from database readiness.
- `deploy/monitoring/prometheus.yml` and `alerts.yml` document blackbox probes and alert thresholds. No external monitor is connected.
- `GO_LIVE_RUNBOOK.md` now includes secret-rotation order, encrypted drill commands, and monitoring probes.

## Core journey coverage
- Vitest covers public feed/trending reads, anonymous post and messaging rejection, and staging-versus-production origin isolation.
- Live HTTP checks cover Explore, Social, About, Governance, Profile, Messages, System Status, `/api/live`, `/api/ready`, public feed reads, and anonymous write rejection.
- Caddy production and staging configs still validate.

## Dependency advisories
The four moderate findings remain because the patched releases are major-version jumps:

| Advisory | Current path | Patched line | Why it was not overridden |
| --- | --- | --- | --- |
| `stream-json` GHSA-528h-pc64-c93x, GHSA-hqr4-qq8f-hg3x, GHSA-mjw6-4jj6-33hc | `@solana/web3.js` → `jayson` → `stream-json@1.9.1` | `>=3.6.0` | 1.x has no patched release; 3.x is a breaking major for `jayson` |
| `cron-parser` GHSA-r9w7-75q6-r884 | `bullmq@5.79.0` → `cron-parser@4.9.0` | `>=5.10.1` | BullMQ 5 still depends on the 4.x API |

Exploitability is limited while financial features stay off and these libraries are not exposed as public JSON-filter endpoints. Mitigation is to keep those paths gated and wait for upstream parent upgrades.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 193/193 with the live server |
| `pnpm release:gate:test` | 122/122 |
| `pnpm build` | pass |
| Live HTTP security / E2E | pass against `http://127.0.0.1:3000` |
| `caddy validate` | pass for production and staging |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm db:encrypted-backup-drill` | pass, 175/175 tables restored after AES-256-GCM round trip |
| `pnpm audit` | 4 moderate, 0 critical/high/low |
| Browser CSP / overflow | pass on desktop and 390px |

`/api/health` remained ok, `/api/live` returned live, `/api/ready` returned ready, database healthy, `financialFeaturesEnabled=false`, and `pgpRegistrationEnabled=false`.

## Rehearsed vs static-only
- Rehearsed against the local MariaDB instance: `db:verify`, unencrypted backup drill history, and the new encrypted backup/restore drill.
- Rehearsed against the local production server: live HTTP security/E2E, `/api/live`, `/api/ready`, and browser CSP/overflow checks.
- Static or template-only: Docker image/Compose boot (Docker is absent), Caddy certificate issuance, Prometheus/blackbox deployment, IONOS/Cloudflare DNS, and public staging on `staging.skycoin4444.com`.

## Limitations
- Live DNS, public certificates, and a public deploy were intentionally not performed.
- Staging has not been exercised on the real `staging.skycoin4444.com` host.
- Independent security review, operator-hosted MySQL, and connected monitoring remain open.
- Four moderate upstream advisories remain.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 53 recommendations
1. Exercise a real staging host with `.env.staging` and `Caddyfile.staging` after the operator provides infrastructure.
2. Connect the `/api/live` and `/api/ready` probes to an external monitor.
3. Revisit `stream-json` and `cron-parser` when `@solana/web3.js` / `jayson` and BullMQ publish compatible patched parents.
4. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled until independent review.
