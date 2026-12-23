# SKYCOIN4444 — Production Release Candidate Plan

**Status: NOT APPROVED FOR PUBLIC PRODUCTION**  
**Purpose:** turn the current source package into a testable, auditable release candidate. This document is a plan, not a certification or claim that controls have passed.

## Release policy

- Keep `PGP_REGISTRATION_ENABLED=false` until proof-of-possession, browser-side signing, CSRF/origin protections, key revocation/rotation, recovery, abuse controls, automated tests, and independent review are complete.
- Keep `ENABLE_FINANCIAL_FEATURES=false` until counsel has reviewed the product and jurisdictional obligations, providers approve the integration, threat modeling and independent security review are complete, and reconciliation/refund/incident processes are tested.
- Do not advertise a certification, audit, uptime level, token price, APY, custody capability, or financial service unless current evidence supports the exact claim.
- Begin with a private, invite-only beta using non-financial functionality and synthetic/test data.

## Ordered release gates

### Gate 0 — Source and dependency integrity

- [x] Reconcile `package.json` and `pnpm-lock.yaml`; latest GitHub Actions run confirms the importer is current.
- [x] Run `pnpm install --frozen-lockfile` in clean GitHub Actions run `51329400397`.
- [x] Pin CI Node and pnpm versions and enable dependency caching. Build provenance/SBOM remains open.
- [ ] Run dependency vulnerability and license scans; triage every critical/high issue.
- [ ] Generate an SBOM and archive the exact source commit and build artifact digest.

### Gate 1 — Build and automated quality

- [ ] `pnpm check` passes with zero TypeScript errors.
- [ ] `pnpm test` passes; add meaningful unit, integration, and regression coverage for auth, authorization, AI, moderation, and feature flags.
- [ ] `pnpm build` succeeds from a clean checkout.
- [ ] Add browser E2E tests for registration, login, logout, session expiry, onboarding, HOPE AI, learning progress, reporting/blocking, and account deletion.
- [ ] Verify mobile layouts, keyboard navigation, screen reader labels, and supported browser matrix.

### Gate 2 — Identity and account security

- [ ] Confirm OAuth callback allowlists, state/nonce validation, PKCE where supported, secure cookies, session rotation, logout invalidation, and CSRF/origin protections.
- [ ] Add rate limits and abuse monitoring to authentication and recovery endpoints.
- [ ] Complete PGP proof-of-possession challenge signing and replay protection before enabling PGP enrollment.
- [ ] Define key loss, revocation, rotation, multi-device, and account recovery flows; test them.
- [ ] Have an independent reviewer assess authentication and authorization boundaries.

### Gate 3 — HOPE AI and community safety

- [ ] Set provider allowlists, per-user quotas, global spend caps, timeouts, retries, and a tested emergency kill switch.
- [ ] Add privacy disclosures, retention limits, and controls for user-provided sensitive content.
- [ ] Evaluate prompt injection, data leakage, unsafe outputs, abuse, and model/provider failure modes.
- [ ] Verify report, block, moderation queue, escalation ownership, and response SLAs before public social features.

### Gate 4 — Data and operations

- [ ] Apply migrations to a clean staging database and test upgrades from the prior schema.
- [ ] Prove encrypted backups and a timed restore drill; document RPO/RTO.
- [ ] Configure TLS, security headers, least-privilege service accounts, secret manager, log redaction, monitoring, and alert routing.
- [ ] Test rate limiting, resource exhaustion behavior, graceful shutdown, and rollback.
- [ ] Complete incident response, vulnerability disclosure, support, and business continuity runbooks.

### Gate 5 — Legal, privacy, and independent assurance

- [ ] Counsel reviews terms, privacy notice, cookies/tracking, data processing, retention/deletion, age/accessibility requirements, and relevant jurisdictions.
- [ ] Determine whether any proposed token, wallet, exchange, custody, staking, payment, or rewards feature triggers financial-services, money-transmission, securities, sanctions, tax, or consumer-protection obligations.
- [ ] Commission an independent application penetration test and remediate findings; obtain a retest letter.
- [ ] Select any formal assurance target (for example, SOC 2) with an accredited/qualified assessor; do not describe a readiness checklist as certification.

### Gate 6 — Controlled launch

- [ ] Deploy to staging with production-like configuration and no real funds.
- [ ] Complete invite-only beta, support rehearsal, abuse drills, rollback rehearsal, and post-incident exercise.
- [ ] Release manager signs every gate with commit, artifact digest, evidence link, reviewer, date, and residual-risk acceptance.
- [ ] Gradually increase traffic with monitored rollback thresholds.

## Current known blockers from the reviewed package

1. The latest clean CI run passes dependency metadata checks, dependency audit, and frozen-lockfile installation.
2. The release regression suite is blocked by an invalid regular expression in `scripts/ci-workflow.test.mjs`; the remaining CI quality steps were skipped.
3. Staging `.env` and provider credentials are not configured; OAuth, database, AI provider, and deployment connectivity remain unverified.
4. PGP enrollment and financial operations remain intentionally disabled pending implementation and independent review.
5. No independent security audit, legal opinion, compliance attestation, production deployment, or staging restore-drill evidence is included.

## Evidence required for a release decision

Store CI logs, SBOM, vulnerability scan, test reports, E2E recordings, migration/restore logs, security test report, legal approvals, operational runbooks, and signed release checklist in a controlled evidence repository. Each artifact must identify the exact commit and build digest. A missing artifact is **not verified**, never a pass.

## Latest hardening delta — 23 December 2026

- The release gate now cross-checks every direct dependency in `package.json` against the pnpm lockfile importer and validates safe feature defaults in `.env.example`.
- Regression coverage is available through `pnpm release:gate:test` (4 isolated cases).
- GitHub Actions run `51329400397` confirms the pinned pnpm setup, dependency audit, and frozen-lockfile install pass.
- The release regression suite currently fails because `scripts/ci-workflow.test.mjs` contains malformed regex literals; the remaining quality steps were skipped.
- Staging `.env` is still not configured. Keep production release blocked until full CI and staging evidence are available.
