# SKYCOIN4444 Production Checklist

This checklist is for anyone evaluating or preparing to run the platform.

## Must be true before real traffic or investment in production
- [ ] Dependencies installed and lockfile respected (`pnpm install --frozen-lockfile`)
- [ ] TypeScript check passes (`pnpm check`)
- [ ] Production build succeeds (`pnpm build`)
- [ ] Full test suite passes on clean environment
- [ ] MySQL instance provisioned, migrations applied, backups configured
- [ ] All secrets in environment variables only (never committed)
- [ ] `ENABLE_FINANCIAL_FEATURES=false` (keep disabled until independent review)
- [ ] PGP registration remains disabled
- [ ] Health endpoint (`/api/health`) monitored
- [ ] Logging, error tracking, and alerting in place
- [ ] Independent security review completed
- [ ] Staging environment exercised end-to-end

## Current strengths (from Sprints 22–44)
- Block-aware messaging and discovery
- Hardened session cookies
- Fail-closed financial and charity paths
- Moderation audit trail
- Privacy and AI transparency disclosures
- 124+ static regression tests

## Honest status
Early-access evaluation candidate. Not production-ready, not audited.

## Quick static check
Run `node scripts/readiness-gate.mjs` for a lightweight posture verification.
