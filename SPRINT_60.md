# SKYCOIN4444 — Sprint 60: Seed-catalog quarantine, leftover mock sweep, and ops readiness

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 59 commit `9ced5869ff6225f37c5cdfab0673581a434352a6`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub mirror, public go-live, push, or pull-request update was made.

## Goal
Quarantine unused seed catalogs, finish the leftover demo/mock/legacy sweep, confirm staging/monitoring/S3 docs against current behavior, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Seed catalogs and leftover mocks
Unused invented catalogs were emptied or quarantined so they cannot leak into a live path:

- `server/dhgate-engine.ts` now exports empty `DHGATE_PRODUCTS` and `DHGATE_REVIEWS`. Public marketplace and DHgate routes still do not import it.
- Unused `server/cipher-defi-engine.ts` and `server/blockchain-web3-engine.ts` no longer seed token prices, pools, farms, NFT floors, TVL, APY, or DAO votes.
- `client/src/core/personas/personaEngine.ts` keeps `SEED_PERSONAS` empty.
- Unused `SAMPLE_ACHIEVEMENTS` is empty. Daily quest catalogs stay empty.

Live leftover mock routes now present honest unpublished or disabled states:

- `/school` mounts the honest SkySchool outlines. Enrollment, rewards, and certificates stay unpublished.
- `/crm`, `/audit-log`, `/agents`, `/learning`, `/economics`, `/book`, `/token`, `/ai-trading`, `/cross-chain`, and adjacent leftover dashboards no longer invent records.
- `/privacy` and `/ghost-mode` no longer invent privacy scores, scan results, substitute identities, or invisibility claims.
- Unused `NotificationsHub.tsx` no longer invents trading or activity alerts.

Live invented figures were fail-closed:

- `prices.live` no longer prepends a simulated SKY444 quote and no longer publishes hardcoded fallback prices when CoinGecko fails.
- Commerce, analytics, bonus-feature, token-metric, tokenomics, ICO public figures, and seed swap pools stay unpublished while financial features are off.
- Public `sky444` treasury, burn, farming, emissions, and analytics queries return unpublished zeros or empty lists while financial features are off.
- NFT mint, drop, settlement, and achievement mutations fail closed while financial features are off.

`manus.im` deploy leftovers remain gone. `server/_core/llm.ts` still uses the Forge chat fallback as a runtime provider, not a deploy hook. Founder portraits on `/about` were not changed.

## Smoke, runbook, monitoring, and cron-parser
`scripts/smoke-verify.mjs` now prefers `SPRINT60_BASE_URL` and also checks `/school`, `/crm`, `/audit-log`, `/agents`, `/learning`, `/economics`, `/book`, `/token`, `/ai-trading`, `/cross-chain`, `/privacy`, and `/ghost-mode`.

`deploy/monitoring/README.md` still documents `/api/live` and `/api/ready` as no-store JSON contracts. `scripts/post-dns-check.sh` remains a read-only post-DNS curl script and does not change nameservers. `GO_LIVE_RUNBOOK.md` records `node dist/migrate.js`, the Railway staging verification checklist, S3/R2 variable names, and the `/school`, `/privacy`, and `/ghost-mode` honesty checks.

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
| `pnpm test:static` | 240/240 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | exit 1; 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 18 routes × 2 viewports, including rewritten leftover pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. `/api/live` and `/api/ready` returned no-store JSON contracts. `prices.live` returned CoinGecko market rows and did not include `sky444`. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s60/` and `/opt/cursor/artifacts/s60_*`. Walkthrough video: `/opt/cursor/artifacts/s60_honest_routes_walkthrough.webm`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, connected external monitor, public DNS cutover.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unused simulation engines that tests still import, such as `server/sky444-chain-economy.ts` and `server/phase5-adapters.ts`, keep in-memory fixtures. Live public routers fail closed while financial features stay off.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 61 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. After IONOS DNSSEC completes for `.com`, run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
4. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
5. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
6. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
