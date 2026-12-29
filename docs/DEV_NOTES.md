# Development Notes — Founder Profile, Account README, and Project Documentation

## Documentation updates

- Canonical founder profile: `docs/FOUNDER_PROFILE.md`.
- GitHub account profile README: `blueskyler-a444a/blueskyler-a444a/README.md`.
- Founder name: Skyler Blue Spillers.
- Role: Founder of SKYCOIN4444.
- Project website: https://skycoin4444.com
- Source repository: https://github.com/blueskyler-a444a/production-skycoin4444
- Public profile: https://skylerbluespillers.online/
- Digital business card: https://hihello.com/p/32726c50-1db4-4836-b8e0-2a602ced806b
- Ecosystem areas: HOPE AI / HopeAI, SkyHope, SkySchool, SkyMarket, community, learning, games, and language exchange.
- Engineering areas: software engineering, full-stack development, AI integration, blockchain technology, cybersecurity-minded engineering, cloud computing, and DevOps.

## Developer lines and engineering priorities

- Keep founder attribution and project links consistent across the GitHub account profile, project README, founder profile, and public materials.
- Describe SKYCOIN4444 as an evolving project; do not imply every listed feature is complete or production-ready.
- Prioritize repairing and testing existing games, including their controls, wheels, round progression, scoring, and reset behavior.
- Keep game mechanics transparent and testable; do not represent simulated points or rewards as cash or withdrawable cryptocurrency.
- Improve first-user onboarding, navigation, mobile layouts, accessibility, and clear error states.
- Maintain CI checks for type safety, linting, unit/integration tests, and production builds.
- Record test commands, results, environment, and commit SHA before making verification claims.
- Keep financial functionality, token transfers, payouts, and wagering disabled unless implementation, legal, operational, and independent security reviews approve them.
- Keep private keys and credentials out of source control; use environment secrets and rotate any exposed credentials.
- Update release notes and documentation whenever implementation or operational status changes.

## Accuracy and media safeguards

- Treat project feature descriptions as scope, not proof that features are complete or production-ready.
- Do not claim security certification, audited financial functionality, revenue, user counts, or production readiness without current evidence.
- The image previously supplied with the founder text was captioned “Kyler Silas — Brooke Owens Fellowship.” It has not been established as a photo of Skyler Blue Spillers; do not use it as the founder portrait without identity and rights verification.
- Do not imply endorsement or official affiliation with public figures, companies, or external tokens.

## Follow-up work

- Review the founder profile and account README whenever professional links or project scope change.
- Link new sprint notes from the project documentation index.
- Continue the game reliability sprint with reproducible tests and clear acceptance criteria.
- Verify staging and production behavior independently before announcing deployment completion.


## Commercial-readiness sprint

- Sprint 1 business plan and evidence gates: [docs/business/100k-business-sprint-01.md](./business/100k-business-sprint-01.md).
- Keep the initial commercial focus on a verified onboarding → learning/language practice → bounded HOPE AI journey.
- Treat credential rotation, the live financial-feature flag, MySQL backups/restore, PGP review, payment operations, and staging parity as explicit release gates.
- Pricing, customer counts, revenue, retention, and valuation figures are hypotheses until supported by measured evidence.


## Cash economics and unit-economics controls

- Canonical proposed cash model: [docs/business/CASH_ECONOMICS_MODEL.md](./business/CASH_ECONOMICS_MODEL.md).
- Keep fiat accounting separate from SKY444T test-unit activity; never assign a USD value to the $0-value Sepolia token.
- Distinguish GMV, settled platform revenue, vendor/creator payables, charity payables, processor fees, refunds, contribution margin, and operating profit.
- Treat subscription prices and marketplace take rates as hypotheses until validated with customers, vendors, actual provider fees, and accounting/legal review.
- Do not count wagers, raffles, token sinks, burns, or simulated allocations as cash revenue.
