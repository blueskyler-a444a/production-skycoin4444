# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [x] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`) — verified 2026-12-23
- [x] TypeScript check passes (`pnpm check`) — verified 2026-12-23
- [x] Lint gate passes (`pnpm lint`) — verified 2026-12-23
- [x] Production build succeeds (`pnpm build`) — verified 2026-12-23
- [x] Full test suite passes on clean environment — Vitest 2118/2118, static suite 155 passed / 1 skipped without a live server, release-gate tests 117/117 on 2026-12-23
- [x] Critical and high dependency vulnerabilities remediated — `pnpm audit` moved from 221 findings (8 critical, 71 high, 117 moderate, 25 low) to 34 findings (0 critical, 0 high, 29 moderate, 5 low) on 2026-12-23
- [x] Production Content Security Policy enabled and browser-checked on `/`, `/status`, `/system-status`, and `/mining` with zero CSP console violations
- [x] Local MySQL/MariaDB provisioned in this environment, Drizzle migrations applied, `/api/health` reports database healthy, and a backup/restore drill passed — verified 2026-12-23
- [ ] Production/staging MySQL hosted by the operator, with encrypted off-host backups and retention
- [ ] All secrets in environment variables only (never committed) — `.env.example` exists; live secrets are still operator-supplied
- [x] `ENABLE_FINANCIAL_FEATURES=false` (keep disabled until independent review)
- [x] PGP registration remains disabled
- [ ] Health endpoint (`/api/health`) monitored — endpoint reports honest database status; no external monitor is connected
- [ ] Logging, error tracking, and alerting in place — structured logger exists; no aggregation or alerting
- [ ] Independent security review completed
- [ ] Staging environment exercised end-to-end
- [ ] Remaining moderate/low dependency findings remediated

## Current strengths (from Sprints 22–48)
- Block-aware messaging and discovery
- Hardened session cookies and 7-day session TTL
- Fail-closed financial and charity paths, including Stripe webhooks while financial features are off
- Admin-only `/api/cache-stats` and `/api/metrics`
- Moderation audit trail
- Privacy and AI transparency disclosures
- Typecheck, lint, production build, Vitest, and static regression gates now pass
- Honest health, price-ticker, mining-preview, and status copy
- Production frontend mounts after the circular vendor-chunk crash was removed
- Production CSP hashes the inline Manus runtime script
- High-visibility investor/ICO marketing and several simulated modules are gated or rewritten

## Honest status
Early-access evaluation candidate. Not production-ready, not audited. Quality gates, local MySQL verification, CSP, lint, and critical/high dependency remediation now pass in this environment. Independent review, staging, monitoring, remaining moderate/low advisories, `schema-extended.ts` coverage, and leftover simulated modules remain open.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
