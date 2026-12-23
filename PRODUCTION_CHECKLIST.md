# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [x] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`) — verified 2026-12-23
- [x] TypeScript check passes (`pnpm check`) — verified 2026-12-23
- [x] Lint gate passes (`pnpm lint`) — verified 2026-12-23
- [x] Production build succeeds (`pnpm build`) — verified 2026-12-23
- [x] Full test suite passes on clean environment — Vitest 2139/2139, static suite 193/193 with a live server, release-gate tests 122/122 on 2026-12-23
- [x] Critical and high dependency vulnerabilities remediated — `pnpm audit` reports 4 moderate findings and 0 critical/high/low on 2026-12-23
- [x] Production Content Security Policy enabled and browser-checked on `/`, `/explore`, `/social`, `/system-status`, and `/mining` at desktop and 390px with zero CSP console violations
- [x] Local MySQL/MariaDB provisioned in this environment, Drizzle migrations applied from scratch, `/api/health` reports database healthy, and a backup/restore drill passed — verified 2026-12-23
- [x] `drizzle/schema-extended.ts` tables used by the live server are journaled as `0012_schema_extended_tables` and verified present
- [x] Automated E2E/integration coverage exists for auth/session lifecycle, admin endpoint authorization, messaging rejection, CSP/security headers, and fail-closed financial/PGP gates
- [x] Public chrome, Home hero, and core empty/loading states were visually checked on desktop and 390px mobile with zero horizontal overflow
- [x] Desktop header is a single row; Quick Launch destinations live in the Explore drawer; market-data notice appears only on crypto/market pages — verified 2026-12-23
- [x] Encrypted AES-256-GCM backup/restore drill passed against local MariaDB — 175/175 tables on 2026-12-23
- [x] Production env validator, `/api/live`, `/api/ready`, and monitoring templates exist in the repository — verified 2026-12-23; no external monitor is connected
- [ ] Production/staging MySQL hosted by the operator, with encrypted off-host backups and retention
- [ ] All secrets in environment variables only (never committed) — `.env.example` exists; live secrets are still operator-supplied
- [x] `ENABLE_FINANCIAL_FEATURES=false` (keep disabled until independent review)
- [x] PGP registration remains disabled
- [ ] Health endpoint (`/api/health`) monitored — endpoint reports honest database status; no external monitor is connected
- [ ] Logging, error tracking, and alerting in place — structured logger, `/api/live`, `/api/ready`, and Prometheus alert templates exist; no aggregation or external alerting is connected
- [ ] Independent security review completed
- [x] Production Docker/Caddy configs, canonical-origin wiring, and `GO_LIVE_RUNBOOK.md` are in the repository — verified 2026-12-23; live DNS and public HTTPS were not changed
- [ ] Staging environment exercised end-to-end on `staging.skycoin4444.com`
- [ ] Domain, Caddy HTTPS, and DNS go-live for `skycoin4444.com` completed
- [ ] Remaining moderate dependency findings remediated — 4 upstream findings remain in `stream-json` and `cron-parser`

## Current strengths (from Sprints 22–52)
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
- Production Compose, Caddy redirects, canonical origin, and the go-live runbook are ready in the repository without a public deploy
- Header chrome is a single row, encrypted backup drills pass locally, and liveness/readiness probes exist

## Honest status
Early-access evaluation candidate. Not production-ready, not audited. Quality gates, local MySQL verification, CSP, lint, schema-extended migrations, E2E security coverage, critical/high dependency remediation, Sprint 50–52 UI polish, deployment configs, and the encrypted backup drill now pass in this environment. Independent review, real staging on `staging.skycoin4444.com`, connected monitoring, four remaining moderate advisories, OAuth/object-storage configuration, leftover simulated modules, and live domain/HTTPS go-live remain open.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
