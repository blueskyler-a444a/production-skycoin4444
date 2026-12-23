# SKYCOIN4444 — Sprint 58: Language-exchange, video-chat, webhook, and leftover mock honesty

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 57 commit `4a4dc30a2cc73b6d1798ea378c34cfa351598516`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub mirror, public go-live, push, or pull-request update was made.

## Goal
Rewrite leftover language-exchange, video-chat, and webhook mocks, plus adjacent simulated routes uncovered in the audit, so none invent users, conversations, video streams, delivery logs, telemetry, prices, or balances. Routes backed by the database keep stored-data queries and drop demo fallbacks. Routes with no live backend show honest unpublished or disabled states with a next action. Tighten smoke coverage, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Honest leftover routes
Language-exchange tables exist and were empty in this environment. Those pages now read stored records and show loading, empty, error, or sign-in states:

- `/language-partners` reads `languageExchange.getPartners` and no longer falls back to invented partners.
- `/practice-sessions` reads stored sessions for the signed-in account.
- `/progress-tracking` reads stored language progress for the signed-in account.
- `/teaching-opportunities` reads stored teacher profiles. Paid rates and bookings stay hidden while financial features are off.
- `/bounty-system` reads stored translation bounties and does not invent rewards or XP.
- `/translation-social` reads stored public posts. Live translation overlays stay unpublished.
- `/translation-community` reads stored communities.
- `/platform-dashboard` reads stored language-exchange counts.
- `/webhooks` lists stored endpoints for the signed-in account. Live delivery logs, success rates, and fake test events were removed.

The language-exchange and teaching tRPC routers now query the existing Drizzle tables instead of returning hardcoded partners, teachers, bounties, or proficiency figures. Paid teaching bookings fail closed while `ENABLE_FINANCIAL_FEATURES` is false.

Fully mocked routes with no live backend now use `HonestPreviewPage` with a next action:

- `/video-chat`, `/video-chat/:partnerId`, `/messaging`, `/language-exchange-admin`
- `/api-keys`, `/chat`, `/actions`, `/api-explorer`
- `/logistics`, `/shadow-relay`, `/create/audio`, `/event-planner`
- `/game/dice`, `/game/slots`, `/game/blackjack`, `/game/crash`, `/game/roulette`, `/game/plinko`
- `/games/block-builder`, `/games/crypto-quiz`, `/games/token-tap`, `/gaming-for-charity`
- `/crypto-mine`, `/trump-mining`

`/platform-map` labels webhooks as stored endpoints with live delivery unpublished. Arcade tournament and quest cards no longer advertise SKY444 prize or token-reward amounts.

## Smoke, runbook, and cron-parser
`scripts/smoke-verify.mjs` now also checks rewritten shells for `/language-partners`, `/practice-sessions`, `/video-chat`, `/webhooks`, `/messaging`, `/game/dice`, and `/chat`.

`GO_LIVE_RUNBOOK.md` records that local smoke rehearsal covers those honest unpublished catalog shells.

`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is still `5.81.6` and still depends on `cron-parser@4.9.0`. Latest BullMQ is `6.9.0` and depends on `cron-parser@5.10.7`. The patched parser line is `>=5.10.1`, and `cron-parser@5.11.0` is published, but BullMQ 5 cannot take that parser without a major upgrade. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

## Founder media
`/media/founder-1-glasses.jpg` through `/media/founder-5-car.jpg` still return `image/jpeg`. About portraits loaded with non-zero natural sizes, no clipping overflow, and no broken images on desktop or 390px. Founder portraits on `/about` were not changed.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 230/230 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 22 routes × 2 viewports, including rewritten leftover pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. `languageExchange.getPartners` returned an empty stored list, and `languageExchange.getStats` returned zero stored counts. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s58/` and `/opt/cursor/artifacts/s58_*`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, connected external monitor, public DNS cutover.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unrouted leftovers such as `TeamWorkspace.tsx` and `SignUpFlow.tsx` still contain demo records, but they are not mounted on a public route.
- `/mining` still presents a disabled rewards preview rather than a full unpublished shell.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 59 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. After IONOS DNSSEC completes for `.com`, run the documented post-DNS curl checks. Do not change nameservers from this repository.
4. Finish remaining in-repo honesty work on `/mining` reward copy and any unrouted demo modules before they are mounted.
5. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
6. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
7. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
