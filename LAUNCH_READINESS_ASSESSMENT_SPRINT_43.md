# SKYCOIN4444 — Launch readiness assessment (Sprint 43)

Date: 2026-12-22

## Honest status
This codebase is **not production-ready** and should not be described as audited, certified, or live for real-money features.

## What is in good shape
- Static regression suite: 124/124 tests passed (source-contract checks).
- Block-aware private messaging, discovery feed, and social graph foundations.
- Session cookie hardening and short-lived PGP verification sessions.
- PGP registration remains disabled with clear proof-of-possession requirements.
- Financial features fail-closed; central status endpoint reports them disabled.
- Moderation reports, snapshots, appeals, and explainable audit trail exist.
- Privacy summary, charity transparency note, and integration status endpoints present.
- Skip-to-content link and main content target for basic accessibility.
- Developer setup notes and extended release-gate test script.

## Critical gaps before any public launch
1. Full dependency install + TypeScript check + production build + Vitest suite on a clean environment.
2. Live MySQL integration tests and migration verification.
3. Dependency vulnerability scan and remediation.
4. Independent security review (especially PGP, auth, and any future financial paths).
5. Staging deployment with monitoring, backups, and incident-response runbooks exercised.
6. Payment-provider integration (if ever enabled) with compliance and custody review.
7. Full accessibility audit and browser E2E tests.
8. Operational monitoring, alerting, and backup/restore drills.

## Deployment notes
- Use Docker Compose or the provided Dockerfile for containerized runs.
- Set all secrets via environment variables; never commit .env.
- Keep ENABLE_FINANCIAL_FEATURES=false and PGP registration disabled.
- Database: run Drizzle migrations against a dedicated MySQL instance; take backups before migrations.
- Monitoring: add health checks, log aggregation, and uptime alerts before traffic.

## Recommendation
Treat the current state as an early-access / internal evaluation candidate only. Do not launch publicly or enable real-money features until the gaps above are closed and independently verified.
