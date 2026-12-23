# SKYCOIN4444 — Sprint 57: Deeper catalog honesty, stored-data ops pages, and smoke coverage

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from secondary-catalog commit `a1b1b24a5cd5f8beeac39517ada82b3b847d79a6`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub mirror, public go-live, or pull-request update was made.

## Goal
Audit remaining deeper catalog routes — dating, age-gated feeds, and leftover AI/ops simulators — so none invent live telemetry, prices, balances, or live product claims. Mocked routes now show honest unpublished or disabled states with a next action. Routes with real stored-data queries keep those queries and drop demo fallbacks. Tighten smoke coverage, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Honest deeper routes
Fully mocked dating, age-gated, gaming-reward, and AI/ops simulator pages now use `HonestPreviewPage` with a next action:

- `/dating`, `/dating/matches`, `/dating/chat/:id`, `/dating/matchmaker`, `/dating/premium`, `/match-space`, `/entity-profile/:id`
- `/nsfw`, `/shadowfans`, `/adult`, `/nsfw-feed`, `/18plus`, `/age-gate`, `/content-vault`
- `/sentiment`, `/devops`, `/economy-control`, `/company-simulator`, `/data-lake`
- `/adaptive-personalization`, `/ai-agents`, `/ai-personas`, `/creator-intelligence`
- `/automation-workflows`, `/automation-engine`, `/agent-debate`, `/agent-coordination`
- `/system-observability`, `/unhidden`, `/unhidden-interface`, `/hope-ai-control`
- `/world-brain`, `/world-simulation`, `/memory-system`, `/memory-constellation`
- `/analytics-products`, `/reputation-system`, `/ai-training-loops`, `/adaptive-roadmap`
- `/battle-pass`, `/spin`, `/clan-wars`

Pages that already had stored-data paths kept those queries and dropped demo fallbacks:

- `/predictive-systems` reads `platform.stats` and no longer invents churn, trend, or revenue forecasts.
- `/enterprise-analytics` reads stored economy health and the signed-in risk score. DAU, revenue, retention, and price fallbacks were removed.
- `/situation-room` reads orchestrator, economy, governance, and risk queries. The LIVE badge and invented citizen counts were removed.
- `/achievements` reads `gamefi.achievements` and no longer invents unlocks or SKY444 rewards.
- `/ai-brain` keeps signed-in chat, code, and learning tools. Invented module accuracy, LIVE AI copy, and “smarter than ChatGPT” claims were removed.
- `/ai-intelligence` keeps stored health and scoring queries. Hardcoded latency and service badges were removed.
- `/ai-tools` labels previously LIVE tools as Available.
- `/platform-map` labels rewritten dating, age-gated, sentiment, DevOps, vault, and persona routes as unpublished previews.
- `/ai-intelligence-hub` redirects to `/ai-intelligence`.

`HonestPreviewPage` now uses tighter mobile spacing, stacked full-width actions, and clearer unpublished typography.

## Smoke, runbook, and cron-parser
`scripts/smoke-verify.mjs` now also checks rewritten catalog shells for `/dating`, `/nsfw-feed`, `/age-gate`, `/sentiment`, `/devops`, `/situation-room`, and `/ai-brain`.

`GO_LIVE_RUNBOOK.md` records that local smoke rehearsal covers those honest unpublished catalog shells.

`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is `5.81.6` and still depends on `cron-parser@4.9.0`. Latest BullMQ is `6.9.0` and depends on `cron-parser@5.10.7`. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

## Founder media
`/media/founder-1-glasses.jpg` through `/media/founder-5-car.jpg` still return `image/jpeg`. About portraits loaded with non-zero natural sizes, no clipping overflow, and no broken images on desktop or 390px.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 226/226 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 22 routes × 2 viewports, including rewritten deeper pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s57/` and `/opt/cursor/artifacts/s57_*`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, connected external monitor, public DNS cutover.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, leftover language-exchange and video-chat mocks, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 58 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. After IONOS DNSSEC completes for `.com`, run the documented post-DNS curl checks. Do not change nameservers from this repository.
4. Continue honest-state work on leftover language-exchange, video-chat, webhook, and other catalog routes that still seed mock partners, sessions, or messages.
5. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
6. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
