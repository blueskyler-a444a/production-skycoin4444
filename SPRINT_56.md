# SKYCOIN4444 — Sprint 56: Secondary catalog honesty, probe contracts, and post-DNS verification

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from founder-portrait commit `00ab4a80d3ccdb78886c5edad59e803ba6439e6c`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, public go-live, or pull-request update was made.

## Goal
Audit remaining secondary catalog, commerce, community, explorer, media, and utility routes for leftover invented telemetry, simulated prices, dead CTAs, broken `/manus-storage/` references, or misleading live copy. Tighten `/api/live` and `/api/ready` contracts, add a local read-only smoke script, document external monitoring and post-DNS checks, and keep the production-hardening gates green.

## Honest secondary routes
Fully mocked commerce, media, creator, gaming, and utility pages now use `HonestPreviewPage` with a next action:

- `/live`, `/live-gifting`, `/tip-jar`, `/tips`, `/payout`, `/payout-dashboard`
- `/subscriptions`, `/stream-gifting`, `/nft-gallery`, `/p2e-shop`, `/checkout`
- `/creator/:handle`, `/art-store`, `/digital-art`, `/sky-store`, `/store`
- `/events`, `/features`, `/mobile-app`, `/browser-extension`, `/beta`
- `/developer`, `/api-docs`, `/affiliate`
- `/creator-analytics`, `/creator-monetization`, `/creator-studio`
- `/live-reactions`, `/scheduler`, `/content-scheduler`
- `/gaming`, `/games`, `/tournaments`, `/quests`

Pages that already had stored-data paths kept those queries and dropped demo fallbacks:

- `/discover` reads `explore.discoverUsers` and `explore.getTrending`, with empty states.
- `/feed` no longer references missing `TRENDING_TAGS`, unpublished AI World posts, or fake creator counts.
- `/community` lists stored communities only. Channel, role, token-gated, and official social destinations are unpublished. Mobile tabs wrap instead of overflowing.
- `/stories` uses `story.feed` only and no longer seeds demo story groups.
- `/channels`, `/vod-archive`, `/streaming`, `/create/live`, `/reels`, `/trending`, `/hashtags`, `/search`, `/order-history`, and `/creator` keep stored records and disable unpublished payouts, reviews, invoices, and demo stream keys.
- `/knowledge-base` keeps the honest FAQ, including “No ICO, presale, whitelist, or public token offering is open”.
- `/platform-map` labels rewritten routes `PREVIEW` instead of `LIVE` where the product is unpublished.
- Duplicate `/shop` → `P2EShop` routing was removed; `/shop` redirects to `/marketplace`.

## Monitoring and post-DNS checks
`/api/live` and `/api/ready` now send `Cache-Control: no-store`. Ready success and failure payloads include `timestamp`. Probe bodies still omit secrets.

`scripts/smoke-verify.mjs` is a local read-only check of:

- `/api/live`, `/api/ready`, `/api/health`
- no-store headers and secret-like leakage
- CSP on `/`
- founder `/media/` JPEGs
- Caddy redirect strings and optional `caddy validate`

`GO_LIVE_RUNBOOK.md` now records external uptime-monitor settings for `/api/live` and `/api/ready`, plus post-DNS curl commands for `skycoin4444.com`, `www`, `.net`, `.info`, `.store`, and `staging.skycoin4444.com`. `.net`, `.info`, and `.store` are already on Cloudflare nameservers. `.com` is waiting on IONOS DNSSEC completion. This sprint did not change DNS.

## Founder media
`/media/founder-1-glasses.jpg` through `/media/founder-5-car.jpg` still return `image/jpeg`. About and Home portraits loaded with non-zero natural sizes, no clipping overflow, and no broken images on desktop or 390px.

## Security and cron-parser
`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is `5.81.6` and still depends on `cron-parser@4.9.0`. The patched parser line is `>=5.10.1` and is used by BullMQ 6. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 222/222 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 33 routes × 2 viewports, including rewritten secondary pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s56/` and `/opt/cursor/artifacts/s56_*`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, connected external monitor, public DNS cutover.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, leftover deeper catalog routes such as dating, age-gated feeds, and some AI/ops simulators, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 57 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. After IONOS DNSSEC completes for `.com`, run the documented post-DNS curl checks. Do not change nameservers from this repository.
4. Continue honest-state work on remaining deeper catalog routes that still invent telemetry, including dating, age-gated feeds, and leftover AI/ops simulators.
5. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
6. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
