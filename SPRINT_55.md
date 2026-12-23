# SKYCOIN4444 — Sprint 55: Honest leftover modules, S3/R2 storage, and deploy-runbook unblock notes

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 54 commit `607238e77bf1527a06c53e409ef7b3f2263da581`. Financial features and PGP registration stayed disabled. No Railway deploy, environment-variable edit, domain change, live DNS change, public go-live, or pull-request update was made.

## Goal
Replace remaining high-visibility simulated telemetry and dead actions with honest states, make object storage production-ready for S3-compatible / Cloudflare R2 configuration, document the Railway first-deploy unblock, and keep the production-hardening gates green.

## Honest leftover modules
High-visibility leftover pages no longer invent live numbers or silent success:

- `/earn` is an earn preview with no APY, TVL, staker counts, or reward history.
- `/whale-monitor` no longer seeds or simulates a LIVE transaction feed.
- `/farming`, `/launchpad`, and `/yield-farming` state that yield products are disabled.
- `/creator-spotlight` no longer publishes fake subscriber, LIVE, or earnings counts.
- `/action-panel` states that payments and tips are disabled.
- `/anomaly-detection` no longer simulates live sensor telemetry.
- `/video` no longer shows mock reels, picsum thumbnails, fake LIVE streams, or “coming soon” player toasts.
- `/marketplace` replaces `$2.4M` / `1,247` / `100% escrow` stats with unpublished or disabled values, removes sample featured/auction cards, disables DHgate order success, and serves local product placeholders instead of Unsplash.
- `/arcade` no longer claims token earning or SKY444 wagering.
- `/referrals` keeps invite links and states that referral rewards are disabled.
- `/crypto-mine` now carries the simulated-preview banner.
- Explore charity copy, streaming empty-state copy, and Platform Map flags for the rewritten routes are honest.
- About founder caption now sits below the portrait so it remains readable on 390px.

Secondary catalog routes that were already bannered in earlier sprints were left in place. They remain evaluation surfaces, not live products.

## Object storage and media
Live storage now prefers S3-compatible configuration, including Cloudflare R2. Forge remains an optional fallback. The in-memory `s3Adapter` is still a unit-test mock and is not the production path.

Exact names:

- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- `S3_ENDPOINT`, `S3_FORCE_PATH_STYLE`
- AWS aliases: `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- R2 aliases: `R2_BUCKET`, `R2_REGION`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`
- Forge fallback: `BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY`

Behavior while storage is unset, which is the current local production state:

- Public pages keep using bundled `/media/` files.
- Known legacy founder `/manus-storage/` keys still return local SVGs with HTTP 200.
- Unknown keys still return HTTP 503.
- Path traversal keys still return HTTP 400.
- `/api/upload` still requires authentication and returns 503 after auth when storage is unset.
- `/api/health` reports `objectStorageConfigured: false` and backend `none`.

Partial S3/R2 configuration fails `node scripts/check-prod-env.mjs`. Complete configuration is optional. Secret values were not printed.

## Security and cron-parser
`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is `5.81.6` and still depends on `cron-parser@4.9.0`. The patched parser line is `>=5.10.1` and is used by BullMQ 6. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

Additional fail-closed tightening:

- DHgate `placeOrder` now rejects while financial features are off and requires a signed-in user if they are later enabled.
- Whale alerts return an empty list while financial features are off.
- Uploads reject unsupported content types, oversized payloads, and unsafe filenames.

## Deploy runbook
`GO_LIVE_RUNBOOK.md` now records the first Railway unblock: mirror Origin to GitHub and attach that repository, or run `railway up` with `RAILWAY_TOKEN`. This sprint did not perform either step. `Dockerfile`, `railway.toml`, and Caddy configs were revalidated.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 217/217 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for `/`, `/explore`, `/social`, `/wallet`, `/about`, `/system-status`, `/mining`, `/messages`, `/profile`, `/marketplace`, `/arcade`, `/farming`, `/earn`, `/whale-monitor`, `/referrals`, `/creator-spotlight`, `/crypto-mine`, `/video`, and `/anomaly-detection` |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s55/`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled media, unconfigured storage fallbacks, S3/R2 env validation, and browser CSP/overflow/image checks.
- Template or unverified: Railway web deploy, GitHub mirror, `railway up`, configured S3/R2 bucket, `staging.skycoin4444.com` HTTPS, Prometheus/blackbox scrape, connected alerting.

## Limitations
- Object storage is still unconfigured in this environment. The code path is ready; no bucket was provisioned.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, leftover secondary catalog modules, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 56 recommendations
1. After the operator provides a GitHub mirror or `RAILWAY_TOKEN`, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served; keep local placeholders until then.
3. Connect `/api/live` and `/api/ready` to an external monitor.
4. Continue honest-state work on remaining secondary catalog routes that still use simulated copy.
5. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
6. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
