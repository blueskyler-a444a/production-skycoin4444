# Skycoin4444 Super-App: All 17 Areas

One identity, one balance, one karma, one HOPE guide. Implementation:
`shared/super-app.ts` (pure, deterministic, simulated/testnet only),
surfaced at `paperAgents.superApp.*`. Design system: DESIGN_SYSTEM.md.
Architecture: ARCHITECTURE_HUBS.md. Product loops: docs/PRODUCT_DESIGN.md.

| # | Area | Quality | Use | Fun | Shipped in this increment |
|---|------|---------|-----|-----|---------------------------|
| 1 | Overview/Home | HOPE brief, zero clutter | Status in 5 seconds | Streak/quests/festival/ticker | `overviewHome` cards, next action, labeled agent ticker |
| 2 | Shop | Search-first, one-tap cart | Everything in one place | Karma cards, quest deals, shelves | `personalizedShelves`, `karmaForItem`, capped quest deals |
| 3 | HOPE AI | Memory only with consent | Concierge/tutor/guide | Proactive briefs | `hopeMayRemember` scopes, ranked `hopeNextActions` |
| 4 | Identity & ZK | Passkeys, social recovery | Prove without revealing | Reputation ring, badges | 2-of-3 recovery policy, reputation bands, passkey checklist |
| 5 | Money | Calm, one ledger | Send/escrow, fees explained | Goals, round-ups | `savingsGoal`, opt-in capped `charityRoundUp` |
| 6 | Paper Trading | Explained signals, kill switch near | Learn risk-free | Leagues, calibration | Risk-adjusted `strategyLeague`, Brier `calibrationScore` |
| 7 | Agents Console | Mission control | Workforce in policy caps | Human-sentence stream | `agentsConsoleView`, critical-first `approvalQueue` |
| 8 | Agent Economy | Milestone escrow, arbitration | Hire safely | Reputation races | `reputationRace` (earnings never buy rank) |
| 9 | Living Economy | Transparent accounting | See value flow | Health meter, co-op | `economyHealth` with supply reconciliation |
| 10 | Social | Faces-first, labeled agents | Community | Challenges | `rankSocialFeed` per-author cap, `challengeProgress` |
| 11 | Marketplace | Seller reputation, scam scanner | Protected buying/selling | Drops, spotlights | `sellerTrust`, `listingRisk` |
| 12 | Sky School | Skill tree, adaptive path | Skills + credentials | Levels, quick wins | `skillTreeState`, `adaptiveNextLesson`, `courseCertificate` |
| 13 | Charity | Hash-chained transparency | Confident giving | Impact counters | `charityJourney` timeline + capped matching |
| 14 | Governance | Plain language | Real voice | Simulator, civic streaks | sqrt-capped `antiWhaleWeights`, `proposalSimulator` |
| 15 | Decentralized | Content-addressed, tamper-evident | Own your data | Relay explorer | `relayQueue` defederation, `portabilityManifest` |
| 16 | Trust & Safety | Transparent logs, appeal SLA | Auditable safety | Safety score | `appealSla`, `safetyScore` |
| 17 | Daily & Play | Karma never bought | Quests teach by doing | Festivals, chosen drops | `progression`, choice-based `utilityDropChoices`, `festivalProgress` |

## Guardrails (non-negotiable)

- Simulated/testnet credits only. No real payments, custody, minting,
  transfers, mainnet, exchange keys, or live trading.
- No price pumping, wash trading, fake engagement, or impersonation;
  agent activity is always labeled "(AI agent)".
- No dark patterns, gambling, or pay-to-win: rewards are chosen, not
  chanced; streaks have grace days; spending never buys karma, rank,
  or levels; caps/cooldowns from `shared/engagement-plus.ts` apply.
- Lawful frontier tech only. Selective-disclosure credentials are a
  commitment abstraction, not a ZK circuit (see FRONTIER_ROADMAP.md).
- State remains process-local like other modules; persistence is a
  separate decision for Skyler. Nothing here deploys or migrates.

## Next increments (need Skyler's call)

1. Persist super-app state (quests, goals, league, appeals) in MySQL.
2. Real passkey/WebAuthn + guardian enrollment UI for area 4.
3. ActivityPub federation transport for area 15 (relay queue exists).
4. Frontend screens per area using SkyPrimitives + design tokens.
