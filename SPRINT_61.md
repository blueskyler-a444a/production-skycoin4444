# SKYCOIN4444 — Sprint 61: Remaining honest-data hardening, UX polish, and Railway ops notes

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 60 commit `717d8307f3bd63888d51d4156c3221bc43fb5a63`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion, public go-live, push, or pull-request update was made.

## Goal
Finish the remaining live leftover mock sweep, polish remaining rough UI on desktop and 390px, update stale Railway/ops notes now that staging and production are already connected, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Remaining leftover mocks
Live leftover mock routes now present honest unpublished or disabled states:

- `/retention` no longer invents day streaks, loyalty tiers, SKY444 milestone payouts, quest completions, or badge unlocks.
- `/governance-wizard` no longer invents a 2,500 SKY444 stake or a submitted community proposal.
- `/create/drop` no longer invents SKY444 prices, supply sales, platform fees, or a launched drop.
- Unrouted `UnifiedFeed`, `Pricing`, `EnterpriseAPI`, `Phase2to4Dashboard`, and `SecurityCompliance` catalogs no longer invent posts, plan prices, API quotas, market-size figures, or audit events.
- `/creator` no longer publishes SKY444 earnings, paid-tier prices, or enabled tip settings.
- Live stream donations stay disabled in the viewer UI. Marketplace listing prices are labeled preview prices. Charity and charity-leaderboard pages no longer publish SKY444 raised totals or a Donate Now action. Community create disables token-gated and paid types. Order history no longer publishes SKY444 totals. KYC levels no longer claim dollar-per-day limits.
- `server/payment-integration.ts` no longer invents payment sessions, Stripe or crypto receipts, payment history, invoices, or refunds.
- `/2fa` no longer issues a shared TOTP secret, QR code, backup codes, or a fake verified enrollment. Settings no longer invents a wallet address, Chrome-on-macOS session, or login history.
- `/ai-market-agents` no longer invents live SKY444 signals, agent cycles, or ICO statistics. Public `aiMarket` queries stay empty or unpublished while financial features are off.
- `/blockchain-custody` no longer registers wallets, signs transactions, or broadcasts to a network. Custody mutations fail closed while financial features are off.
- Mission Control marketplace listings can still be stored as free previews. SKY444 settlement, paid prices, and published balances stay disabled.
- `/tournament-bracket` no longer invents SKY444 prize pools or a join action. Tournament entry fails closed while financial features are off.

Real working features stayed in place: governance proposals still read stored records, charity campaign applications still submit for review, community create still works for public and private communities, marketplace listings can still be stored with checkout disabled, and founder portraits on `/about` were not changed.

## Visual polish
Charity Hub metric cards and tabs now wrap or scroll on 390px without horizontal page overflow. Settings tabs wrap on 390px. AI persona feed header stacks on small screens. Creator hub tabs wrap. Ecosystem copy no longer claims that every feature is live and connected.

## Railway, monitoring, and cron-parser
Read-only Railway inspection confirmed staging (`staging.skycoin4444.com`) and production (`skycoin4444-web-production.up.railway.app`) are connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `44b2db3`. A GitHub mirror and initial `RAILWAY_TOKEN` are no longer blockers for the first staging deploy.

`GO_LIVE_RUNBOOK.md` and `deploy/monitoring/README.md` now record that connected state. Remaining operator steps are promoting newer approved sprints to `main`, completing the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, configuring external uptime monitoring for `/api/live` and `/api/ready`, and configuring S3/R2 media storage if uploaded media must be served.

`scripts/smoke-verify.mjs` now prefers `SPRINT61_BASE_URL` and also checks `/retention`, `/governance-wizard`, `/create/drop`, `/creator`, `/charity-leaderboard`, `/ai-persona-feed`, `/2fa`, `/ai-market-agents`, `/blockchain-custody`, `/tournament-bracket`, `/settings`, and `/platform-map`.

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
| `pnpm test:static` | 245/245 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | exit 1; 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 22 routes × 2 viewports, including rewritten leftover pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. `/api/live` and `/api/ready` returned no-store JSON contracts. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s61d/` and `/opt/cursor/artifacts/s61d_*`. Walkthrough video: `/opt/cursor/artifacts/s61d_honest_routes_walkthrough.webm`. Settings tabs were also checked on desktop and 390px: 10/10 with wrapping tabs and unpublished 2FA, session, and wallet copy.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Read-only Railway inspection: staging and production web services connected to GitHub `main` at commit `44b2db3`.
- Unverified from this sprint: promoting newer sprints to `main`, a staging exercise of those newer commits, configured S3/R2 bucket, connected external monitor, and the IONOS → Cloudflare nameserver switch.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway currently serves commit `44b2db3`, not this hardening branch.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unused simulation engines that tests still import keep in-memory fixtures. Live public routers fail closed while financial features stay off.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 62 recommendations
1. After the operator promotes an approved newer sprint to `main`, exercise staging on `staging.skycoin4444.com` with the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. Complete the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, then run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
4. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
5. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
6. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
