# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [x] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`) — verified 2026-12-23
- [x] TypeScript check passes (`pnpm check`) — verified 2026-12-23
- [x] Production build succeeds (`pnpm build`) — verified 2026-12-23
- [x] Full test suite passes on clean environment — Vitest 2118/2118 and static suite 145/145 on 2026-12-23
- [ ] MySQL instance provisioned, migrations applied, backups configured
- [ ] All secrets in environment variables only (never committed) — `.env.example` exists; live secrets are still operator-supplied
- [x] `ENABLE_FINANCIAL_FEATURES=false` (keep disabled until independent review)
- [x] PGP registration remains disabled
- [ ] Health endpoint (`/api/health`) monitored — endpoint exists and reports honest degraded/unavailable database status; no external monitor is connected
- [ ] Logging, error tracking, and alerting in place — structured logger exists; no aggregation or alerting
- [ ] Independent security review completed
- [ ] Staging environment exercised end-to-end
- [ ] Dependency vulnerabilities remediated — `pnpm audit` still reports 8 critical and 71 high findings

## Current strengths (from Sprints 22–47)
- Block-aware messaging and discovery
- Hardened session cookies and 7-day session TTL
- Fail-closed financial and charity paths, including Stripe webhooks while financial features are off
- Moderation audit trail
- Privacy and AI transparency disclosures
- Typecheck, production build, Vitest, and static regression gates now pass
- Honest health, price-ticker, mining-preview, and status copy
- Production frontend mounts after the circular vendor-chunk crash was removed

## Honest status
Early-access evaluation candidate. Not production-ready, not audited. Quality gates that can run without MySQL now pass. Live database, dependency remediation, independent review, and staging remain open.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
