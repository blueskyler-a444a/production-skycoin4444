# SKYCOIN4444 — Sprint 63: cron-parser mitigation, leftover honesty, and promotion readiness

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 62 commit `b97ce731065d412d14d503377f2224190fd24cec`. Financial features and PGP registration stayed disabled. No Railway deploy, Cloudflare change, DNS change, secret edit, GitHub promotion to `main`, or public go-live was made.

## Goal
Evaluate the remaining moderate `cron-parser@4.9.0` advisory, finish leftover synthetic-data and UX issues not covered in Sprint 62, add executed fail-closed tests, and confirm migrations `0000`–`0014` plus health, backup, and Caddy configs are ready for a later promotion of this branch.

## cron-parser evaluation
`pnpm audit` still reports 1 moderate finding: `cron-parser@4.9.0` via `bullmq@5.79.0` ([GHSA-r9w7-75q6-r884](https://github.com/advisories/GHSA-r9w7-75q6-r884)). The advisory is unbounded cron-field expansion that can exhaust heap in `CronExpressionParser.parse()`.

Upgrade options checked:

- Latest `cron-parser` 4.x is still `4.9.0`. There is no `4.9.1`.
- Latest BullMQ 5 is `5.81.6` and still depends on `cron-parser@4.9.0`.
- The patched parser line is `>=5.10.1`. `cron-parser@5.11.0` is published.
- Latest BullMQ is `6.9.1` and depends on a 5.x parser. BullMQ 6 was not approved.
- A lockfile override from `cron-parser@4.9.0` to 5.x is unsafe for BullMQ 5, which still uses the 4.x API.

No clean, verified upgrade passed every gate, so the lockfile stayed pinned.

Mitigation applied instead:

- Application code does not import `bullmq` or `cron-parser`. `server/queue-workers.ts` is a custom in-memory queue.
- `sprint.scheduleRecurring` is admin-only and rejects untrusted cron strings through `assertSafeCronExpression`.
- Heartbeat create/update paths validate cron expressions before scheduling.
- Regression tests confirm the lockfile pin, the absence of BullMQ imports, admin-only scheduling, and rejection of expressions such as `0 0 */0 * * *`.

Risk remains accepted: an unauthenticated or ordinary signed-in user cannot supply a cron string to BullMQ, and financial features stay off. Revisit when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.

## Remaining leftover honesty and UX
Live leftover routes and APIs now present stored, unpublished, or disabled states:

- `/trust-safety` reads journaled `trust_scores.overallScore` instead of missing snake_case columns, so public safety stats return 200. Empty journals show **Unpublished** rather than a fake average. Trust scores remain a local activity heuristic.
- Trust-safety moderation rules, rule toggles, actions, audit logs, and rate-limit stats are admin-only. Ordinary signed-in users no longer see or change those controls.
- `/explore` and `/streaming` no longer present stored stream rows as verified live broadcasts. Viewer counts and donations stay unpublished. Live ingest remains unpublished.
- `/guilds` disables war declarations. `gamefi.declareWar` no longer deducts SKY444 while financial features are off. The leaderboard column is labeled Reputation.
- `gamefi.claimDailyReward` no longer awards SKY444 while financial features are off.
- `enterprise.economy.mint`, `burn`, and `applySinkPressure` fail closed while financial features are off. Governance v2 votes ignore client-supplied voting power and always record power `1`.
- `/charity` no longer claims verified impact. `/charity-leaderboard` no longer invents Diamond, Platinum, or Gold donor tiers.
- `/notification-intelligence` describes stored notifications and a local preview ranking. Notification rows are keyboard-reachable buttons.
- Mobile bottom navigation labels `/earn` as **Hub**.
- OS shell and TopCommandBar clip horizontal overflow on desktop. Founder portraits on `/about` were not changed.

Earlier Sprint 63 commits already fail-closed leftover analytics, trust-system, behavioral-intelligence, product-brain, HopeAI, OS Discover/Execute/Identity, decentralized identity, citizen passport, life command, advanced admin, ecosystem GitHub fallbacks, and gamification rewards. Redirects added earlier remain: `/login` → `/signup`, `/home` → `/`, `/videos` → `/video`, `/escrow` → `/marketplace`, `/platform-status` → `/status`, `/whitepaper` → `/book`.

## Tests
Executed coverage now includes:

- Sprint 62 fail-closed source and live-shell checks for `/free-will`, `/global-ops`, `/power-tools`, referrals, compliance copy, and unpublished revenue/rewards.
- Sprint 63 tRPC checks for unpublished gamification, admin-only cron scheduling, GitHub fallback honesty, unpublished recommendation reasons, journaled trust-safety stats, admin-only moderation APIs, and fail-closed burn/war/daily-reward mutations.
- Cron expression unit tests and lockfile/source assertions that untrusted cron cannot reach BullMQ.
- Live HTTP checks for rewritten leftover shells, `/api/health`, `/api/live`, `/api/ready`, and founder JPEGs.

## Operational and promotion readiness
- Journaled migrations `0000`–`0014` are present. `0013_marketplace_supplier_workflow` matches GitHub `main`. `0014_supplier_product_submissions` adds Drizzle `--> statement-breakpoint` markers so a fresh migrate can apply the three SQL statements. Staging that already applied `0014` skips it by journal timestamp.
- Local `pnpm db:verify` applied the journal and confirmed 170 schema tables and 181 live tables.
- Backup/restore drill passed 181/181 tables. Encrypted AES-256-GCM drill passed 181/181 tables.
- `/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, `pgpRegistrationEnabled=false`. `/api/live` and `/api/ready` returned no-store JSON contracts.
- Production and staging Caddyfiles validate with `CADDY_ACME_EMAIL` set.
- Railway staging was reported by the operator to have migrations `0000`–`0014` applied and core read endpoints returning 200. Production migration remains a separate operator step outside this branch.
- This sprint did not promote the branch to `main`, deploy, or change DNS.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2153/2153 |
| `pnpm test:static` | 254/254 with the live server |
| `pnpm release:gate:test` | 126/126 |
| `pnpm build` | pass |
| Live HTTP security / CSP | pass against `http://127.0.0.1:3000` |
| `node scripts/smoke-verify.mjs` | pass |
| `caddy validate` | pass for production and staging with `CADDY_ACME_EMAIL` set |
| `pnpm db:verify` | pass, 170 schema tables present, 181 live tables |
| Backup / encrypted backup drills | pass, 181/181 tables |
| `pnpm audit` | exit 1; 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for rewritten leftover pages, OS shell, founder media, and redirects |

Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors on public routes. Anonymous 401 responses on signed-in queries were ignored as expected. A first UI pass later hit the global 1000-request / 15-minute limiter; after a local server restart the remaining 390px redirects and OS-shell checks passed.

Screenshots are under `/opt/cursor/artifacts/s63/` and `/opt/cursor/artifacts/s63_*`. Walkthrough video: `/opt/cursor/artifacts/s63_honest_routes_walkthrough.webm`.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, backup/restore, live HTTP, Caddy syntax, bundled founder media, smoke probes, and browser CSP/overflow/image checks.
- Operator-reported: Railway staging has migrations `0000`–`0014` applied and core read endpoints returning 200.
- Unverified from this sprint: promoting this branch to `main`, a production migration pass, configured S3/R2 bucket, connected external monitor, and the IONOS → Cloudflare nameserver switch.

## Limitations
- Object storage is still unconfigured in this environment.
- Railway currently serves GitHub `main`, not this hardening branch, until the operator promotes an approved sprint.
- Independent review, connected monitoring, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- Unused simulation engines that tests still import keep in-memory fixtures. Live public routers fail closed while financial features stay off.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 64 recommendations
1. After the operator promotes an approved newer sprint to `main`, exercise staging on `staging.skycoin4444.com` with the Railway Staging Verification Checklist.
2. Connect `/api/live` and `/api/ready` to an external monitor using the runbook intervals.
3. Complete the IONOS → Cloudflare nameserver switch for `skycoin4444.com`, then run `bash scripts/post-dns-check.sh`. Do not change nameservers from this repository.
4. Configure S3-compatible or Cloudflare R2 storage only if uploaded media must be served.
5. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
6. Keep `ENABLE_FINANCIAL_FEATURES=false` and `PGP_REGISTRATION_ENABLED=false` until independent review.
