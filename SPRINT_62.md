# SKYCOIN4444 — Sprint 62: Remaining honest-data hardening, navigation polish, and Railway ops notes

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 61 commit `6a4e61135efb91618bae0218b10df5748863ffd5`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion, public go-live, push, or pull-request update was made.

## Goal
Finish the remaining live leftover mock sweep on secondary routes, polish remaining rough UI on desktop and 390px, update stale Railway/ops notes now that staging and production have moved past `44b2db3`, re-check BullMQ 5 / `cron-parser`, and keep the production-hardening gates green.

## Remaining leftover mocks
Live leftover mock routes now present honest unpublished or disabled states:

- `/free-will` no longer invents governance participation, proposal quality, or consensus scores. Missing engine metrics stay unpublished.
- Governance health no longer defaults average participation to 85. Unmeasured participation stays 0 on the server and unpublished in the UI.
- `/global-ops` no longer claims that Genesis Vote #001 passed or that tokens are stakeable, earnable, swappable, or airdrop-eligible. The heatmap stays empty while financial features are off and does not invent regional user counts.
- `/power-tools` no longer toggles fake feature flags or downloads a placeholder export. Keyboard shortcuts and user-id copy remain.
- `/dashboard` no longer shows a fake notification badge of 3. The bell opens `/notifications`.
- `/referrals` now points invite links at `/signup?ref=`. Pending rewards stay unpublished, and the how-it-works copy no longer promises a bonus.
- Mobile Earn now opens `/earn`. `/join` redirects to `/signup` and preserves the query string. Platform Map impact analytics now opens `/charity`, and `/charity-analytics` redirects there.
- `/compliance-center` states that stored consents and data-rights requests are not regulated KYC. Stored review records remain.
- `/ai-tools` no longer advertises live market entry signals. `/arcade` no longer says “Compete for prizes” or “Spin to win”.
- Mission Control revenue stays unpublished. `/citizen-passport` no longer invents a Genesis Citizen join date or staking-reward privileges.
- `/leaderboard` no longer describes earners. Unrouted `Leaderboards.tsx` no longer publishes dollar or SKY earnings.
- Top command bar copy no longer claims instant swaps, staking rewards, prize payouts, or referral earnings.

Real working features stayed in place: governance proposals still read stored records, compliance consents and data-rights requests still use stored procedures, referral counts still read stored stats after sign-in, and founder portraits on `/about` were not changed.

## Visual polish
Global operations tabs wrap on 390px. Dashboard quick-access uses three columns on small screens. Leaderboard tabs wrap. Free Will, power tools, referrals, compliance, arcade, citizen passport, and AI tools pages keep `overflow-x-hidden`. Dashboard back and notification controls, power-tools back and copy controls, referral copy, and AI tools search now have accessible names.

## Railway, monitoring, and cron-parser
Read-only Railway inspection confirmed staging (`staging.skycoin4444.com`) and production (`skycoin4444-web-production.up.railway.app`) are connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `67e1548` (`Add supplier product workflow tests to release gate`). Newer hardening sprints on this branch are still not on `main`.

`GO_LIVE_RUNBOOK.md` and `deploy/monitoring/README.md` now record that connected state. Remaining operator steps are promoting newer approved sprints to `main`, completing the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, configuring external uptime monitoring for `/api/live` and `/api/ready`, and configuring S3/R2 media storage if uploaded media must be served.

`scripts/smoke-verify.mjs` now prefers `SPRINT62_BASE_URL` and also checks `/free-will`, `/global-ops`, `/power-tools`, `/referrals`, `/compliance-center`, `/ai-tools`, `/arcade`, `/citizen-passport`, `/leaderboard`, `/dashboard`, `/earn`, `/join`, and `/charity-analytics`.

`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0`. Latest BullMQ 5 is still `5.81.6` and still depends on `cron-parser@4.9.0`. Latest BullMQ is `6.9.1` and depends on `cron-parser@5.10.7`. The patched parser line is `>=5.10.1`, and `cron-parser@5.11.0` is published, but BullMQ 5 cannot take that parser without a major upgrade. There is no `cron-parser@4.9.1`. A BullMQ 5 bump would not remove the advisory, a lockfile override to cron-parser 5.x would be unsafe for BullMQ 5, and BullMQ 6 was not approved. Risk remains accepted while scheduled BullMQ jobs stay unused and financial features stay off.

## Founder media
`/media/founder-1-glasses.jpg` through `/media/founder-5-car.jpg` still return `image/jpeg`. About portraits loaded with non-zero natural sizes, no clipping overflow, and no broken images on desktop or 390px.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 249/249 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | exit 1; 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for 16 routes × 2 viewports, including rewritten leftover pages and founder media |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`, and `objectStorageConfigured=false`. `/api/live` and `/api/ready` returned no-store JSON contracts. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes.

Screenshots are under `/opt/cursor/artifacts/s62/` and `/opt/cursor/artifacts/s62_*`. Walkthrough video: `/opt/cursor/artifacts/s62_honest_routes_walkthrough.webm`. Settings tabs were also checked on desktop and 390px: 10/10 with wrapping tabs and unpublished 2FA, session, and wallet copy.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Read-only Railway inspection: staging and production web services connected to GitHub `main` at commit `67e1548`.
- Unverified from this sprint: promoting newer sprints to `main`, a staging exercise of those newer commits, configured S3/R2 bucket, connected external monitor, and the IONOS → Cloudflare nameserver switch.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway currently serves commit `67e1548`, not this hardening branch.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unused simulation engines that tests still import keep in-memory fixtures. Live public routers fail closed while financial features stay off.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 63 recommendations
1. After the operator promotes an approved newer sprint to `main`, exercise staging on `staging.skycoin4444.com` with the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. Complete the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, then run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
4. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
5. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
