# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [x] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`) — verified 2026-12-23
- [x] TypeScript check passes (`pnpm check`) — verified 2026-12-23
- [x] Lint gate passes (`pnpm lint`) — verified 2026-12-23
- [x] Production build succeeds (`pnpm build`) — verified 2026-12-23
- [x] Full test suite passes on clean environment — Vitest 2139/2139, static suite 249/249 with a live server, release-gate tests 126/126 on 2026-12-23
- [x] Critical and high dependency vulnerabilities remediated — `pnpm audit` reports 1 moderate finding and 0 critical/high/low on 2026-12-23
- [x] Production Content Security Policy enabled and browser-checked on core routes plus rewritten leftover, secondary, dating, age-gated, AI/ops, language-exchange, video-chat, webhook, school, CRM, privacy, Ghost Mode, retention, governance-wizard, creator-drop, charity, creator-hub, 2FA, AI market-agent, custody, tournament-bracket, settings, free-will, global-ops, power-tools, referrals, compliance, arcade, citizen-passport, and leaderboard routes at desktop and 390px with zero CSP console violations
- [x] Home, About, and other founder slots use bundled `/media/` founder JPEGs; known legacy `/manus-storage/` founder keys return those local photos with HTTP 200 when object storage is unconfigured — verified 2026-12-23
- [x] S3-compatible / Cloudflare R2 storage path exists, fails closed when unset, and documents exact variable names without requiring a live bucket — verified 2026-12-23
- [x] Local MySQL/MariaDB provisioned in this environment, Drizzle migrations applied from scratch, `/api/health` reports database healthy, and a backup/restore drill passed — verified 2026-12-23
- [x] `drizzle/schema-extended.ts` tables used by the live server are journaled as `0012_schema_extended_tables` and verified present
- [x] Automated E2E/integration coverage exists for auth/session lifecycle, admin endpoint authorization, messaging rejection, CSP/security headers, and fail-closed financial/PGP gates
- [x] Public chrome, Home hero, founder photos, and core empty/loading states were visually checked on desktop and 390px mobile with zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors
- [x] Desktop header is a single row; Quick Launch destinations live in the Explore drawer; market-data notice appears only on crypto/market pages — verified 2026-12-23
- [x] Encrypted AES-256-GCM backup/restore drill passed against local MariaDB — 175/175 tables on 2026-12-23
- [x] Production env validator, `/api/live`, `/api/ready`, local `scripts/smoke-verify.mjs`, and monitoring templates exist in the repository — verified 2026-12-23; no external monitor is connected
- [x] Railway staging and production web services are connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `67e1548` — verified 2026-12-23; newer hardening sprints are not on `main` until the operator promotes them
- [x] Header keyboard tab stops, labeled Explore search, labeled theme buttons, and zoom-friendly viewport checked on desktop and 390px — verified 2026-12-23
- [x] High-visibility leftover simulated modules now present honest disabled or unpublished states — verified 2026-12-23
- [x] Secondary catalog, commerce, community, explorer, media, and utility routes audited in Sprint 56 now present honest unpublished, empty, or disabled states — verified 2026-12-23
- [x] Dating, age-gated, and leftover AI/ops simulator routes audited in Sprint 57 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Language-exchange, video-chat, webhook, and adjacent leftover mock routes audited in Sprint 58 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Unrouted demo modules, `/mining` reward copy, remaining invented catalogs, and marketplace leftover mock UI audited in Sprint 59 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Unused seed catalogs, leftover CRM/school/privacy/Ghost Mode mocks, simulated SKY444 quotes, and fail-closed NFT/farming figures audited in Sprint 60 now present honest unpublished, empty, or disabled states — verified 2026-12-23
- [x] Remaining live leftover mocks on `/retention`, `/governance-wizard`, `/create/drop`, creator hub, charity, marketplace preview prices, fail-closed payment history, fake 2FA, invented market signals, SKY444 marketplace settlement, and custody broadcast audited in Sprint 61 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [x] Remaining live leftover mocks on `/free-will`, `/global-ops`, `/power-tools`, `/dashboard`, `/referrals`, `/compliance-center`, `/arcade`, `/citizen-passport`, `/leaderboard`, and related navigation audited in Sprint 62 now present honest unpublished, stored-data, or disabled states — verified 2026-12-23
- [ ] Production/staging MySQL hosted by the operator, with encrypted off-host backups and retention
- [ ] All secrets in environment variables only (never committed) — `.env.example` exists; live secrets are still operator-supplied
- [x] `ENABLE_FINANCIAL_FEATURES=false` (keep disabled until independent review)
- [x] PGP registration remains disabled
- [ ] Health endpoint (`/api/health`) monitored — endpoint reports honest database and object-storage status; no external monitor is connected
- [ ] Logging, error tracking, and alerting in place — structured logger, `/api/live`, `/api/ready`, and Prometheus alert templates exist; no aggregation or external alerting is connected
- [ ] Independent security review completed
- [x] Production Docker/Caddy configs, canonical-origin wiring, and `GO_LIVE_RUNBOOK.md` are in the repository — verified 2026-12-23; live DNS and public HTTPS were not changed from this sprint
- [ ] Staging environment exercised end-to-end on `staging.skycoin4444.com` after a newer approved sprint is promoted to `main`
- [ ] Domain, Caddy HTTPS, and DNS go-live for `skycoin4444.com` completed — remaining operator step is the IONOS → Cloudflare nameserver switch
- [ ] Remaining moderate dependency findings remediated — 1 upstream finding remains in `cron-parser@4.9.0` via BullMQ 5. Latest BullMQ 5 still pins `cron-parser@4.9.0`. The patched line is `>=5.10.1`, and BullMQ 6 was not approved. Exposure is limited while scheduled BullMQ jobs are unused and financial features stay off.
- [ ] Object storage bucket configured by the operator — code supports S3-compatible / R2 and Forge fallback; this environment still has storage unset
- [x] Remaining deeper catalog modules rewritten or bannered — Sprint 62 closed leftover free-will governance fallbacks, global-ops token capability claims, fake power-tool flags and exports, dashboard notification badges, referral bonus copy, compliance KYC theater, arcade prize copy, citizen-passport staking privileges, and leaderboard earnings copy

## Current strengths (from Sprints 22–62)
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
- Production Compose, Caddy redirects, canonical origin, and the go-live runbook are ready in the repository without a public deploy from this sprint
- Header chrome is a single row, encrypted backup drills pass locally, and liveness/readiness probes exist
- Railway staging and production web services are connected to `blueskyler-a444a/production-skycoin4444@main`
- `stream-json` was removed from the dependency tree by overriding `jayson` to 5.1.0
- Public pages load bundled founder photos, and known legacy founder storage keys no longer 503 when object storage is unset
- Watch preview, embed SDK, school certificates, messaging, profile analytics, Explore trending, and Social tips now present honest disabled or empty states
- Earn, farming, whale monitor, creator spotlight, marketplace stats, arcade wagering copy, referrals, video catalog, and anomaly detection now present honest unpublished or disabled states
- Live storage can use S3-compatible or Cloudflare R2 configuration and stays fail-closed when unset
- The go-live runbook records that GitHub `main` is already attached; remaining operator steps are promoting newer sprints, the IONOS → Cloudflare nameserver switch, external monitoring, and optional S3/R2 storage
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

## Honest status
Early-access evaluation candidate. Not production-ready, not audited. Quality gates, local MySQL verification, CSP, lint, schema-extended migrations, E2E security coverage, critical/high dependency remediation, Sprint 50–62 UI/a11y polish, deployment configs, S3/R2-ready storage, smoke verification, and the encrypted backup drill now pass in this environment. Railway staging (`staging.skycoin4444.com`) and production (`skycoin4444-web-production.up.railway.app`) are connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `67e1548`. Independent review, promotion of newer approved sprints to `main`, a staging exercise of those newer commits, connected monitoring, one remaining moderate `cron-parser` advisory, operator-configured object storage, and the IONOS → Cloudflare nameserver switch for `skycoin4444.com` remain open.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
