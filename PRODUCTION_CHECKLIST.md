# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [x] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`) — verified 2026-12-23
- [x] TypeScript check passes (`pnpm check`) — verified 2026-12-23
- [x] Lint gate passes (`pnpm lint`) — verified 2026-12-23
- [x] Production build succeeds (`pnpm build`) — verified 2026-12-23
- [x] Full test suite passes on clean environment — Vitest 4491/4491, static suite 428/428 with a live server, release-gate tests 295/295 on 2026-12-23
- [x] Critical and high dependency vulnerabilities remediated — `pnpm audit` reports 1 moderate finding and 0 critical/high/low on 2026-12-23
- [x] Production Content Security Policy enabled and browser-checked on core routes plus rewritten leftover, secondary, dating, age-gated, AI/ops, language-exchange, video-chat, webhook, school, CRM, privacy, Ghost Mode, retention, governance-wizard, creator-drop, charity, creator-hub, 2FA, AI market-agent, custody, tournament-bracket, settings, free-will, global-ops, power-tools, referrals, compliance, arcade, citizen-passport, leaderboard, trust-safety, guilds, streaming, explore, and OS-shell routes at desktop and 390px with zero CSP console violations
- [x] Home, About, and other founder slots use bundled `/media/` founder JPEGs; known legacy `/manus-storage/` founder keys return those local photos with HTTP 200 when object storage is unconfigured — verified 2026-12-23
- [x] S3-compatible / Cloudflare R2 storage path exists, fails closed when unset, and documents exact variable names without requiring a live bucket — verified 2026-12-23
- [x] Local MySQL/MariaDB provisioned in this environment, Drizzle migrations `0000`–`0022` applied, `/api/health` reports database healthy, and a backup/restore drill passed — verified 2026-12-23
- [x] `drizzle/schema-extended.ts` tables used by the live server are journaled as `0012_schema_extended_tables` and verified present
- [x] Automated E2E/integration coverage exists for auth/session lifecycle, admin endpoint authorization, messaging rejection, CSP/security headers, and fail-closed financial/PGP gates
- [x] Public chrome, Home hero, founder photos, and core empty/loading states were visually checked on desktop and 390px mobile with zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors
- [x] Desktop header is a single row; Quick Launch destinations live in the Explore drawer; market-data notice appears only on crypto/market pages — verified 2026-12-23
- [x] Encrypted AES-256-GCM backup/restore drill passed against local MariaDB — 181/181 tables on 2026-12-23
- [x] Production env validator, `/api/live`, `/api/ready`, local `scripts/smoke-verify.mjs`, and monitoring templates exist in the repository — verified 2026-12-23; no external monitor is connected
- [x] Railway staging and production web services are connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `f33e359` — verified 2026-12-23; this hardening branch is not on `main` until the operator promotes it
- [x] Header keyboard tab stops, labeled Explore search, labeled theme buttons, and zoom-friendly viewport checked on desktop and 390px — verified 2026-12-23
- [x] High-visibility leftover simulated modules now present honest disabled or unpublished states — verified 2026-12-23
- [x] Secondary catalog, commerce, community, explorer, media, and utility routes audited in Sprint 56 now present honest unpublished, empty, or disabled states — verified 2026-12-23
- [x] Dating, age-gated, and leftover AI/ops simulator routes audited in Sprint 57 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Language-exchange, video-chat, webhook, and adjacent leftover mock routes audited in Sprint 58 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Unrouted demo modules, `/mining` reward copy, remaining invented catalogs, and marketplace leftover mock UI audited in Sprint 59 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Unused seed catalogs, leftover CRM/school/privacy/Ghost Mode mocks, simulated SKY444 quotes, and fail-closed NFT/farming figures audited in Sprint 60 now present honest unpublished, empty, or disabled states — verified 2026-12-23
- [x] Remaining live leftover mocks on `/retention`, `/governance-wizard`, `/create/drop`, creator hub, charity, marketplace preview prices, fail-closed payment history, fake 2FA, invented market signals, SKY444 marketplace settlement, and custody broadcast audited in Sprint 61 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Remaining live leftover mocks on `/free-will`, `/global-ops`, `/power-tools`, `/dashboard`, `/referrals`, `/compliance-center`, `/arcade`, `/citizen-passport`, `/leaderboard`, and related navigation audited in Sprint 62 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Remaining live leftover mocks, admin-only trust-safety controls, fail-closed leftover token mutations, stored-stream copy, guild-war wagers, charity donor tiers, and OS-shell overflow audited in Sprint 63 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Optional env-gated Sentry wiring, monitor-ready `/api/live` `/api/ready` `/api/health` probes, remaining admin-only seed/cache/fraud procedures, and leftover stored-stream copy audited in Sprint 64 — verified 2026-12-23
- [x] Journaled supplier migrations `0013_marketplace_supplier_workflow` and `0014_supplier_product_submissions` are present; `0014` includes Drizzle statement breakpoints so a fresh migrate can apply it — verified 2026-12-23
- [x] Cloudflare DNS is live for `skycoin4444.com`, `www.skycoin4444.com`, and `staging.skycoin4444.com` — verified 2026-12-23. Apex and staging CNAME to Railway. `www` is proxied.
- [x] `skycoin4444.net`, `skycoin4444.info`, `skycoin4444.store`, and their `www` hosts return HTTP 301 to `https://skycoin4444.com/` — verified 2026-12-23
- [x] `https://staging.skycoin4444.com` answers `/api/live`, `/api/ready`, and `/api/health` with HTTP 200 — verified 2026-12-23
- [x] Railway staging web service has `SENTRY_DSN`, `VITE_SENTRY_DSN`, and `SENTRY_ENVIRONMENT` configured — verified 2026-12-23 by variable name only; values were not read or committed
- [x] Legacy OAuth and password login routes on this branch return HTTP 410 and name PGP signed-challenge as the login method — verified locally 2026-12-23; live `main` already returns the same 410 contract
- [ ] Production/staging MySQL hosted by the operator, with encrypted off-host backups and retention
- [ ] All secrets in environment variables only (never committed) — `.env.example` exists; live secrets are still operator-supplied
- [x] Production `ENABLE_FINANCIAL_FEATURES=false` and `pgpRegistrationEnabled=false` — verified on `https://skycoin4444.com/api/health` 2026-12-23
- [ ] Staging currently reports `financialFeaturesEnabled=true` and `pgpRegistrationEnabled=true` on `/api/health`, and `POST /api/auth/pgp/register` asks for a challenge instead of returning 503. Production stays fail-closed. Staging flags need an operator review before treating staging as fail-closed.
- [x] This repository keeps PGP registration env-gated and fail-closed by default; health `pgpRegistrationEnabled` stays hardcoded false
- [ ] Health endpoint (`/api/health`) monitored — endpoint reports honest database and object-storage status; no external monitor is connected
- [ ] Logging, error tracking, and alerting in place — structured logger, optional env-gated Sentry wiring, `/api/live`, `/api/ready`, and Prometheus alert templates exist. Staging has Sentry DSN variable names configured. Production has no Sentry DSN variables. The currently deployed `main` build does not expose this branch's `/api/runtime-config` or runtime Sentry meta tag, and this sprint did not confirm Sentry event ingest.
- [ ] Independent security review completed
- [x] Production Docker/Caddy configs, canonical-origin wiring, and `GO_LIVE_RUNBOOK.md` are in the repository — verified 2026-12-23
- [ ] Staging environment exercised end-to-end on `staging.skycoin4444.com` after this hardening branch is promoted to `main`
- [x] Domain HTTPS and DNS go-live for `skycoin4444.com` completed — verified 2026-12-23 with live probes, HSTS, CSP, and founder media
- [ ] Remaining moderate dependency findings remediated — 1 upstream finding remains in `cron-parser@4.9.0` via BullMQ 5 ([GHSA-r9w7-75q6-r884](https://github.com/advisories/GHSA-r9w7-75q6-r884)). Latest BullMQ 5 still pins `cron-parser@4.9.0`. There is no `cron-parser@4.9.1`. The patched line is `>=5.10.1`, a 5.x override is unsafe for BullMQ 5, and BullMQ 6 was not approved. The lockfile stays pinned. Application code does not import BullMQ or cron-parser. Untrusted cron strings cannot reach scheduling: `sprint.scheduleRecurring` is admin-only and `assertSafeCronExpression` rejects oversized, unbounded, or unsupported expressions.
- [ ] Object storage bucket configured by the operator — code supports S3-compatible / R2 and Forge fallback; this environment still has storage unset. Production health reports object storage unconfigured. Staging health reports Forge storage configured.
- [x] Remaining deeper catalog modules rewritten or bannered — Sprint 64 closed leftover stored-stream empty states, create-stream mobile truncation, unpublished school/translation figures, and remaining admin-only seed/cache/fraud procedures
- [x] Sprint 65 executed PGP signed-challenge, HTTP 410 legacy login, rate-limit, RBAC, Sky School, charity impact, HOPE AI fallback, wallet fail-closed, error-handling, and Sentry PII tests — verified 2026-12-23
- [x] Sprint 66 executed API/tRPC contract, sanitization, CSP/CSRF, schema/migration, HOPE AI, Sky School, charity, gaming/social/messaging authorization, and Sentry PII tests — verified 2026-12-23
- [x] Sprint 67 merged `main` `86c8091`, applied migrations `0015`–`0019`, and executed economy, boards, PGP, Super Shop, Sky School, and charity-wager tests — verified 2026-12-23
- [x] Sprint 68 polished merged and core routes, labeled catalog figures as modeled or stored, fail-closed sandbox cart and school checkout, and rehearsed Caddy/runbook/PGP-only staging checks — verified 2026-12-23
- [x] Sprint 69 merged `main` `35ca880`, `80b58c3`, `291efcd`, and `2650fea`, kept the PGPony walkthrough on `/login` and `/signup`, unified Home and Social cyber-noir chrome, hid full navigation on the PGP auth pages, and replaced leftover Home archive cards with `/status` plus the flagship repository link — verified 2026-12-23

## Current strengths (from Sprints 22–69)
- Block-aware messaging and discovery
- Hardened session cookies and 7-day session TTL
- Fail-closed financial and charity paths, including Stripe webhooks while financial features are off
- Admin-only `/api/cache-stats` and `/api/metrics`
- Anonymous tRPC mutations fail closed except logout
- Public `/explore` and `/social` pages stay reachable without a session
- Moderation audit trail
- Privacy and AI transparency disclosures
- Typecheck, lint, production build, Vitest, static, and live HTTP regression gates now pass
- Honest health, price-ticker, mining-preview, and status copy
- Production frontend mounts after the circular vendor-chunk crash was removed
- Production CSP hashes the inline Manus runtime script
- Schema-extended tables are migrated and included in backup/restore verification
- High-visibility investor/ICO marketing, fabricated analytics, and several simulated modules are gated or rewritten
- Public header, Home hero, and core empty/loading states now present a quieter production UI
- Production Compose, Caddy redirects, canonical origin, and the go-live runbook are ready in the repository
- Header chrome is a single row, encrypted backup drills pass locally, and liveness/readiness probes exist
- Railway staging and production web services are connected to `blueskyler-a444a/production-skycoin4444@main`
- `stream-json` was removed from the dependency tree by overriding `jayson` to 5.1.0
- Public pages load bundled founder photos, and known legacy founder storage keys no longer 503 when object storage is unset
- Watch preview, embed SDK, school certificates, messaging, profile analytics, Explore trending, and Social tips now present honest disabled or empty states
- Earn, farming, whale monitor, creator spotlight, marketplace stats, arcade wagering copy, referrals, video catalog, and anomaly detection now present honest unpublished or disabled states
- Live storage can use S3-compatible or Cloudflare R2 configuration and stays fail-closed when unset
- Cloudflare DNS is live for the apex, staging, and alias domains; alias hosts 301 to `https://skycoin4444.com/`
- Secondary catalog routes no longer invent live streams, tips, payouts, NFT listings, play-to-earn prizes, or creator analytics
- `/api/live` and `/api/ready` return no-store JSON contracts, and `scripts/smoke-verify.mjs` rehearses probes, CSP, founder media, rewritten catalog shells, and Caddy redirects locally
- Dating, age-gated feeds, and leftover AI/ops simulators no longer invent profiles, adult catalogs, treasury figures, or live telemetry
- Language-exchange pages now read stored partner, session, progress, teacher, bounty, and community records, and video-chat, webhook delivery, arcade wagering, and leftover action-chat mocks no longer invent users, streams, delivery logs, or balances
- `/mining` now states that rewards are disabled and does not publish balances or earned figures; leftover demo modules, vesting, admin orders, revenue, GTM, economic-ledger, and profile-wallet pages no longer invent records
- Local probe curls, `scripts/post-dns-check.sh`, and the Railway staging checklist cover `/api/live`, `/api/ready`, `/mining`, language-exchange, and webhook routes without changing DNS
- Unused DHgate, Cipher DeFi, and Web3 seed catalogs are quarantined; `/school` publishes curriculum outlines only; `/privacy` and `/ghost-mode` no longer invent scores or invisibility claims; `prices.live` no longer publishes a simulated SKY444 quote
- `/retention`, `/governance-wizard`, and `/create/drop` no longer invent SKY444 stakes, streak payouts, or launched drops; payment history no longer invents Stripe or crypto receipts
- `/2fa`, `/ai-market-agents`, `/blockchain-custody`, and Mission Control marketplace checkout no longer invent authenticator secrets, live SKY444 signals, custody broadcasts, or SKY444 settlement
- `/free-will`, `/global-ops`, `/power-tools`, `/referrals`, `/compliance-center`, `/arcade`, and `/citizen-passport` no longer invent governance scores, token capabilities, feature-flag toggles, referral bonuses, regulated KYC, prize payouts, or staking rewards
- `/trust-safety` reads journaled trust-score columns, keeps moderation controls admin-only, and `/explore`, `/streaming`, `/guilds`, and `/charity` no longer invent live broadcasts, war payouts, or donor tiers
- Untrusted cron strings cannot reach BullMQ; the remaining `cron-parser@4.9.0` advisory stays pinned until a compatible patched upgrade exists
- Optional Sentry wiring stays fully disabled until an operator supplies `SENTRY_DSN` or `VITE_SENTRY_DSN`; runtime config never returns the DSN
- `/api/live`, `/api/ready`, and `/api/health` send `Cache-Control: no-store` and stay ready for an external monitor
- Legacy OAuth, password, and register HTTP routes fail closed with HTTP 410; PGP signed-challenge remains the login path
- Production health currently reports financial features and PGP registration disabled

## Honest status
Early-access evaluation candidate. Not production-ready, not audited. Quality gates, local MySQL verification, CSP, lint, journaled migrations through `0022`, E2E security coverage, critical/high dependency remediation, Sprint 50–69 UI/a11y polish, deployment configs, S3/R2-ready storage, smoke verification, optional Sentry wiring, live Cloudflare DNS, and the encrypted backup drill now pass in this environment. Railway staging (`staging.skycoin4444.com`) and production (`skycoin4444.com`) currently run `blueskyler-a444a/production-skycoin4444@main` commit `f33e359`. Production health reports `financialFeaturesEnabled=false` and `pgpRegistrationEnabled=false`. Staging health currently reports both flags true. Independent review, promotion of this hardening branch to `main`, connected monitoring, Sentry ingest confirmation, one remaining moderate `cron-parser` advisory, and operator-configured production object storage remain open.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
