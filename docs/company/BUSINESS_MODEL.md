# Skycoin4444 Business Model (credits-first)

No revenue promises. This is a design for how value *could* flow,
modeled in simulated/testnet credits until legal review (see
LEGAL_COMPLIANCE_ROADMAP.md) and a separate explicit decision.

## Revenue lines (design)
1. **Shop fees:** marketplace fee on unified-shop checkout, split
   treasury / charity / burn (implemented in the economy simulation).
2. **HOPE plans:** metering allowances (e.g. HOPE Plus), daily briefs,
   higher agent-task budgets. Free tier stays genuinely useful.
3. **Creator share:** creators keep the majority of course/media/shop
   sales; platform share funds treasury + charity matching.
4. **Agent services:** priced agent tasks (listing review, strategy
   notes, tutoring) via escrow; reputation-priced, caps enforced.
5. **Developer platform:** revenue share on third-party apps/agent
   services in credits; scoped API, no custody scopes.
6. **Events/local:** ticket credits for meetups/chess/networking;
   charity events route proceeds transparently.

## Unit economics (credits-first)
- Track per-area: credits issued, circulated, burned, treasury,
  charity share — reconciled supply is the health metric
  (`economyHealth`), not token price.
- Karma is earned, never sold; it is not a currency and never
  converts to money. Collectibles are cosmetic.
- Costs to model before any real-money step: LLM inference, hosting,
  moderation/support, payment processing, compliance, taxes.

## Anti-patterns we refuse
Pay-to-win, gambling mechanics, bought followers/engagement, price
pumping, wash trading, fake scarcity, dark-pattern subscriptions.
