# SKYCOIN4444 — Buyer Diligence Baseline

**Prepared:** 29 December 2026  
**Purpose:** establish an honest starting point for improving the project's potential sale value toward the owner's $100,000 target. This is an internal readiness assessment, not an appraisal, offer, or representation that the target value has been achieved.

## Executive assessment

The repository contains a broad software product direction and substantial application code. A buyer cannot value feature count alone. The strongest value evidence will be a reproducible product, safe operations, independently verifiable user and revenue metrics, and clean intellectual-property ownership.

The current repository documentation identifies material diligence blockers. Resolve these before presenting SKYCOIN4444 as launch-ready or as a $100,000 business.

## Current documented blockers

The following are statements recorded in `RELEASE_EVIDENCE_REGISTER.md` and `LAUNCH_READINESS.md` as of 29 December 2026. Recheck each against the live systems before treating it as current:

| Area | Documented position | Required evidence |
|---|---|---|
| Financial feature flag | Live health endpoints were documented as reporting `financialFeaturesEnabled: true`, contrary to the required safe default | Confirm both environments; disable financial functionality until legal/security approval; capture health evidence |
| Credentials | Earlier archives/configuration and a key pasted in chat were documented as exposed | Complete credential rotation and revoke old values; retain a redacted rotation record |
| Database backups | Railway MySQL backups were documented as having no configured schedule / zero backups | Configure scheduled backups, test restore, record dated evidence |
| PGP authentication | Signed-challenge implementation exists, but independent security review remains outstanding | Independent review, revocation/rotation/recovery assessment, browser-side private-key handling evidence |
| Payments and digital assets | Experimental features; not a verified financial product | Keep real-money movement disabled; legal, security, provider, and operational review before any activation |
| Privacy and legal | Counsel-reviewed terms, privacy, retention/deletion, and support process not verified | Publish reviewed policies and operational support ownership |
| Social and language safety | Public-scale moderation and abuse handling not verified | Demonstrate report/block/moderation workflows and response ownership |
| Accessibility and browser QA | Full browser/accessibility matrix not verified | Record keyboard, screen-reader, mobile, and critical-journey results |

References:
- [Release Evidence Register](./RELEASE_EVIDENCE_REGISTER.md)
- [Launch Readiness & Operator Guide](./LAUNCH_READINESS.md)
- [Funding Readiness Brief](./FUNDING_READINESS.md)
- [Demo Readiness Plan](./DEMO_READINESS.md)

## Value-building work plan

### Gate 1 — Trust and operational safety

1. Verify the financial feature flag on staging and production; keep it off until separate approval.
2. Rotate every credential identified in the incident records. Never put replacement secrets in GitHub issues, commits, or chat.
3. Configure database backups and complete a restore drill.
4. Reconcile the release evidence register with current Railway health, deployment, CI, and backup evidence.
5. Obtain independent review of authentication and security-critical flows.

**Exit evidence:** dated, redacted records; passing checks tied to exact commits; successful restore evidence; no unresolved critical/high security findings.

### Gate 2 — One product a buyer can demonstrate

1. Complete the gated SkyTrade market-data reliability work; paper trading remains simulation only.
2. Choose one primary non-financial user journey and make it work end-to-end.
3. Label every capability as shipped, limited, prototype, or planned.
4. Publish a short demo runbook with synthetic accounts and reproducible steps.

**Exit evidence:** a reviewer can repeat the journey in a clean environment and see the same result.

### Gate 3 — Prove demand and economics

Measure only real, privacy-conscious data:
- Sign-ups and activated users, with the activation definition documented.
- Weekly and monthly active users.
- 30-day retention by signup cohort.
- Paying customers, monthly recurring revenue, refunds, gross margin, and customer concentration.
- Hosting, database, AI, storage, email, and support costs.

Do not count paper trades, modeled assets, test credits, simulated commissions, projected sales, or unpaid sign-ups as revenue.

**Exit evidence:** dated analytics exports and reconciled financial records. If there is no revenue yet, say so and show the pilot and monetization experiments honestly.

### Gate 4 — Buyer-ready ownership and operations

Prepare:
- Domain registrar and transfer details.
- Code ownership, contributor/contractor assignments, and third-party license inventory.
- Trademark and brand ownership records, if any.
- Architecture, deployment, backup/restore, monitoring, and incident runbooks.
- Known-issues register and roadmap with shipped/in-progress/planned labels.
- Actual operating costs and financial statements.
- A clean demo and a concise data room.

## Valuation discipline

The $100,000 figure is a target, not a current market valuation. Do not publish it as an established value without buyer evidence. A defensible range should be informed by comparable transactions, verified earnings or recurring revenue where available, product quality, transferability, liabilities, and actual buyer interest.

## Immediate next actions

1. Reconcile and remediate the documented financial-flag, credential-rotation, and backup gaps.
2. Finish Sprint 106 validation before branching Sprint 107 implementation.
3. Use issue #67 to track the full valuation-readiness workstream.
4. Update this baseline only when new evidence is available; retain dates, commit hashes, environment, and evidence links.

## Guardrails

No production deployment, real-money trading, custody, deposits, withdrawals, payouts, token sales, staking, or swaps are authorized by this document. Do not represent simulated functionality as a live financial service.
