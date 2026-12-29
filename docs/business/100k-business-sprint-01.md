# SKYCOIN4444 — $100K Business Sprint 1

**Sprint date:** 29 December 2026  
**Sprint type:** commercial-readiness audit and release-risk prioritization  
**Status:** planning and evidence capture; no production configuration was changed by this documentation sprint.

## Sprint objective

Build a credible path from an evolving software project to a small, independently operable business. Prioritize one useful customer journey, customer validation, recurring revenue experiments, and operational trust. Do not equate feature count, domain ownership, or code volume with business value.

## Repository evidence reviewed

- `LAUNCH_READINESS.md`
- `FUNDING_READINESS.md`
- `PRODUCT_QUALITY_ROADMAP.md`
- `docs/audit/release-status-2026-12-29.md`
- `docs/ops/credential-rotation-checklist.md`
- `package.json`

The repository defines the initial product wedge as onboarding → a learning or language activity → bounded HOPE AI assistance → saved progress / optional sharing. This is a stronger initial commercial proposition than launching every ecosystem module at once.

## Critical release blockers

These are explicitly recorded in the repository's 29 December release audit and must be verified as resolved before public paid onboarding:

1. **Credential rotation — owner action.** Rotate the database, AI provider, Stripe test, Git/AWS, and Resend credentials listed in `docs/ops/credential-rotation-checklist.md`. Never add replacement secrets to GitHub or chat.
2. **Financial functionality — urgent owner action.** The live audit reported `financialFeaturesEnabled: true` on staging and production. Set `ENABLE_FINANCIAL_FEATURES=false` on both Railway environments until implementation, legal, operational, and independent security reviews approve otherwise. This sprint did not change Railway variables.
3. **Backups — operational blocker.** The live audit reported no Railway MySQL backups or schedule. Configure backups and perform a restore drill; a configured backup without a successful restore is not sufficient evidence.
4. **PGP enrollment — controlled release.** Live PGP registration was enabled in the audit. Keep public enrollment controlled until independent review is complete; never transmit private keys.
5. **Payment readiness — no live collection.** Checkout is documented as Stripe TEST mode. Do not collect real customer payments until payment configuration, webhook handling, refund/support operations, legal terms, and security review are verified.
6. **Staging parity and reliability.** Staging email login and storage differ from production; reconcile and test the environments before using staging as release evidence.

## Commercial strategy

### Initial product

Validate one focused offer: **HOPE AI-assisted learning and language practice**. Keep it useful without a wallet, token purchase, or paid upgrade. Games and social features can support discovery and retention after their core journeys and moderation controls are reliable.

### Pricing experiment (hypothesis only)

Test willingness to pay with customer interviews and a small opt-in pilot before implementing paid entitlements:

- Free tier: limited learning activities and a clearly bounded HOPE AI trial.
- Individual premium hypothesis: $10–$15/month for additional learning paths and AI usage.
- Do not advertise this pricing as available until billing, entitlements, usage limits, cancellation, refunds, support, privacy, and taxes are implemented and tested.

### Initial customer validation targets

These are targets, not existing traction or forecasts:

- Interview 15 target users about their learning / language-practice problems.
- Run 10 observed usability sessions on the first-user journey.
- Recruit 25 pilot users who voluntarily test the product.
- Measure activation, repeat use, support issues, AI cost per active user, and willingness to pay.
- Seek the first 10 paying customers only after payment and operational gates are passed.

## Acceptance criteria for this sprint

- [x] Read and reconcile the current launch, funding, product-quality, and release-audit documents.
- [x] Identify the narrowest initial product wedge and proposed commercial hypothesis.
- [x] Record critical owner-operated security and infrastructure blockers.
- [x] Define measurable customer-validation targets and release gates.
- [ ] Owner confirms all exposed credentials have been rotated.
- [ ] Owner confirms `ENABLE_FINANCIAL_FEATURES=false` on both live Railway environments.
- [ ] MySQL backups are configured and a restore drill is evidenced.
- [ ] A staging end-to-end test demonstrates the onboarding → learning → HOPE AI journey.
- [ ] Privacy, terms, support, moderation, and billing operations are reviewed before paid launch.

## Evidence and reporting rules

- Do not claim revenue, paying customers, retention, uptime, security certification, audit completion, or production readiness without dated evidence.
- Keep demo data synthetic and label simulations clearly.
- Track gross revenue, refunds, payment fees, AI/provider costs, hosting, support, and net operating profit separately.
- Distinguish revenue from profit and business valuation from cash available to the owner.
- Do not describe simulated points, tokens, rewards, or marketplace allocations as cash or withdrawable assets.

## Next sprint

After the owner-operated blockers are resolved, implement and test the single first-user journey end to end, instrument privacy-conscious activation and retention events, and run the first 10 usability sessions. Do not expand feature scope until the journey passes acceptance tests.
