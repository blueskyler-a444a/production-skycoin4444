# SKYCOIN4444 — Sprint 59: Leftover demo cleanup, mining honesty, and operational polish

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 58 commit `ef481eb39b448df983621e9f416a18cf83aa7b09`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub mirror, public go-live, push, or pull-request update was made.

## Goal
Finish leftover demo cleanup, make `/mining` copy match the disabled-rewards state, scan remaining invented records and broken empty/error states, polish core routes, add lightweight operational assets, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Honest leftover routes
Unrouted demo modules and remaining invented catalogs now show unpublished or disabled states:

- `TeamWorkspace.tsx` no longer invents channels, members, tasks, or activity analytics.
- `SignUpFlow.tsx` no longer invents remaining spots, reviews, earnings, or welcome credits. Public `/signup` was already honest.
- `/mining` keeps **Rewards disabled** and no longer shows balances, hashes, hash rates, daily mined totals, or earned figures.
- `/vesting` no longer invents a 1B SKY444 supply or allocation percentages.
- `/admin-orders` no longer invents buyers, SKUs, payment methods, or order totals.
- `/profitability` and `/gtm-strategy` no longer invent revenue, ARR, CAC, or conversion figures.
- `/economic-layer` no longer invents SKY444 balances or welcome bonuses. `server/economic-router.ts` now inserts and returns `0` instead of a 100-token fallback.
- `/profile-wallet` no longer invents balances, addresses, or weekly earnings.
- Unrouted `AmbientFeed.tsx`, `MultiCryptoMine.tsx`, and `CryptoHub.tsx` now use honest unpublished shells.
- Unused `StoriesBar.tsx` no longer invents story authors.

Marketplace browsing now reads stored listings only. Search and category chips filter those stored records. Dead DHgate catalog UI was removed, checkout stays disabled for signed-in and signed-out visitors, listing types match the stored enum, and the supplier tab stays unpublished. Category chips and tabs wrap on 390px.

Language-exchange pages gained a shared `LanguageExchangeNav`. `/system-status` now reports `/api/live`, `/api/ready`, and the financial/PGP flags. Messages and webhooks signed-out copy points to the next honest action. Home command chips moved from 10px to 11px. Top command-bar mining labels now say rewards are disabled.

Founder portraits on `/about` were not changed.

## Smoke, runbook, and cron-parser
`scripts/smoke-verify.mjs` now prefers `SPRINT59_BASE_URL` and also checks `/mining`, `/signup`, `/system-status`, `/vesting`, `/admin-orders`, `/profitability`, and `/profile-wallet`.

`deploy/monitoring/README.md` documents local `/api/live` and `/api/ready` curls. `scripts/post-dns-check.sh` is a read-only post-DNS curl script and does not change nameservers. `GO_LIVE_RUNBOOK.md` records the mining, language-exchange, and webhook staging checks.

`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is still `5.81.6` and still depends on `cron-parser@4.9.0`. Latest BullMQ is `6.9.0` and depends on `cron-parser@5.10.7`. The patched parser line is `>=5.10.1`, and `cron-parser@5.11.0` is published, but BullMQ 5 cannot take that parser without a major upgrade. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

## Founder media
`/media/founder-1-glasses.jpg` through `/media/founder-5-car.jpg` still return `image/jpeg`. About portraits loaded with non-zero natural sizes, no clipping overflow, and no broken images on desktop or 390px.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 234/234 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 21 routes × 2 viewports, including rewritten leftover pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. `/api/live` and `/api/ready` returned no-store JSON contracts. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s59/` and `/opt/cursor/artifacts/s59_*`. Walkthrough video: `/opt/cursor/artifacts/s59_honest_routes_walkthrough.webm`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, connected external monitor, public DNS cutover.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unused `server/dhgate-engine.ts` still contains a seed supplier catalog, but public marketplace and DHgate routes no longer render it.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 60 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. After IONOS DNSSEC completes for `.com`, run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
4. Remove or quarantine unused seed catalogs such as `server/dhgate-engine.ts` if they are no longer needed by tests.
5. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
6. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
