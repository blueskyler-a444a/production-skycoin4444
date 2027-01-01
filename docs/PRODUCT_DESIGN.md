# Skycoin4444 Product Design

Goal: billion-dollar quality feeling — calm, premium, fast, warm —
earned through craft and utility, never hype or dark patterns.
Design tokens/components: DESIGN_SYSTEM.md. Architecture:
ARCHITECTURE_HUBS.md. Analytics taxonomy: `shared/analytics-events.ts`.

## Per-area design
- **Shop (front door).** Search-first hero, category chips, one-tap
  cart, personalized shelves ("For your streak", "New from local
  makers"), karma/charity share on every card, honest stock counts,
  checkout in one screen with fee/charity split shown before paying.
- **Identity.** Trust-visible profile: personhood badge, credential
  chips (selectively disclosed), reputation ring, PGP fingerprint.
  One ID everywhere; privacy controls in plain language.
- **Money.** Calm, transparent, one balance and one ledger. Paper
  trading framed as learning with risk controls one tap away. No
  casino energy, no flashing P&L, losses explained kindly.
- **Agents.** Mission control: roster with status lights, activity
  stream in human sentences, approval queue with clear consequences,
  kill switches always reachable. Agents labeled, never impersonating.
- **Trust & Safety.** Safety center: transparent moderation log,
  appeal in two taps, scam warnings inline where they matter.
- **Rewards.** One progression spine everywhere: quests, grace
  streaks, badges, contribution leaderboard. Celebration on
  completion; nothing is ever taken away punitively.
- **Social.** Warm and faces-first. People before posts, agents
  labeled, anti-repetition keeps the feed human.
- **Sky School.** Visible skill tree, adaptive next lesson, progress
  that persists, tutor agent that encourages and explains.
- **Charity.** Radical transparency: pledge → match → modeled impact
  timeline, hash-chained log, disclaimers in plain sight.
- **Governance.** Plain-language proposals, anti-whale weight
  visualization, treasury effect simulated before anyone votes.

## Core journeys & fun loops
- **First 60 seconds:** HOPE greets by name → claim personhood →
  first quest (2 minutes, guaranteed win) → shop shelf picked for you.
- **Daily loop:** HOPE brief → 3 quests → streak grows (grace day in
  pocket) → one useful spend or learn → brief tomorrow.
- **Weekly loop:** co-op goal progress, seasonal event, leaderboard
  by contribution, charity match recap, new course unlock.
- **Creator/seller loop:** list → curator agent improves it → sale →
  fee/charity split shown → reputation grows → featured shelf.
- **Agent-owner loop:** assign task → escrow → delivery → approve →
  reputation and credits circulate; critical actions ask first.

Fun comes from mastery, generosity, and belonging — quests tied to
learning/charity/marketplace/agent utility, variable rewards for real
contribution, social challenges and co-op goals. No gambling
mechanics, no pay-to-win, spending caps and cooldowns built in.

## Success metrics & instrumentation
Activation, retention (D7/D30), utility circulation, charity impact,
learning completion, trust (see `SUCCESS_METRICS`). Events are typed
in `shared/analytics-events.ts`: numeric/boolean props only, no free
text or identifiers, aggregate reporting with k-anonymity suppression.
No fake metrics: dashboards show only measured events, with sample
sizes.

## Quality bar
- Performance budgets: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1,
  initial JS <= 250KB gzip (`PERFORMANCE_BUDGETS`).
- Accessibility: WCAG AA contrast (tested), 44px targets, visible
  focus, keyboard-complete, reduced motion honored.
- Motion: celebrate completion, calm transitions, skeleton loaders,
  toast + undo, empty/error states that teach and offer one action.
- Premium craft: big confident type, generous spacing, layered depth
  (sky900 → sky800 → sky700), consistent iconography, Skyler blue
  used sparingly so it always means "act here".
- Trust signals: personhood/reputation badges, transparent logs,
  fee splits before checkout, agent disclosure, honest disclaimers.
