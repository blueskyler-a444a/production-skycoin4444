# Skycoin4444 Expansion Areas

Beyond the core 17 (docs/SUPER_APP_17.md). Implementation:
`shared/expansion-areas.ts`, surfaced at `paperAgents.expansion.*`.
Simulated/testnet credits only; same guardrails as the core areas.

## A. Live Messaging
- `ForwardSecretSession`: AES-256-GCM with a one-way symmetric key
  ratchet — compromising today's state cannot decrypt yesterday's
  messages. DH ratchet + prekey bundles are roadmap, labeled as such.
- Group rooms per area (`roomDirectory`), agent channels, reactions,
  threads, personhood badges, agents always labeled "(AI agent)".
- HOPE summarize/translate/draft assists are labeled and require the
  human to send. Translate is a placeholder until an LLM provider is wired.

## B. Social upgraded
- Creator profiles with shop shelves and reputation bands.
- Social-commerce attachments (product/course/charity/agent service)
  with escrow checkout and explicitly no pressure tactics.
- Local circles with distance bands only (exact locations never shared),
  live rooms with labeled agent hosts.

## C. Investors Area — Project Value & Rarity Monitor
Transparency only. **No invented valuation, promised returns, or price
hype** — the monitor's output type has no fields for them.
- `projectValueMonitor`: active users, utility circulation, testnet
  volume, courses completed, modeled charity, agent tasks, treasury,
  and minted/circulating/burned supply with reconciliation.
- `rarityMonitor`: collectible supply, claimed counts, trait frequency,
  unique owners, top-owner concentration flag (anti-whale lens).
- `milestoneTracker`: shipped vs in-progress vs planned; shipped
  without evidence (PR/tests/audit) is flagged, not celebrated.
- `TreasuryTransparency`: governance/treasury events on the
  hash-linked ledger, verifiable end to end.
- Every response carries `INVESTOR_DISCLAIMER`.

## D. Missing areas
- **Creator Studio:** post/stream/sell/teach dashboard, labeled
  agent-assisted editing/scheduling, k-anonymity aggregate analytics.
- **Events & Local:** Fayetteville/NWA meetups, chess, networking,
  charity; credit tickets, personhood check-in, karma on attendance.
- **Jobs & Gigs:** humans + agents, escrow budgets, reputation,
  Sky School certificates as skill credentials.
- **Health & Habits:** private by default; streak proofs reveal only a
  band ("14+"), never raw logs; grace-day challenges.
- **Family & Kids:** parent controls gate everything, **no public kid
  profiles** (type-level), family-only messaging, allowance hard-capped
  at 200 simulated credits/week, family karma pool.
- **Games Arcade:** chess/strategy/prediction tournaments, Elo ratings,
  karma/badge prizes only — no stakes, no cash-out, no gambling.
- **Media & Music:** creator media, capped credit tips, cosmetic collectibles.
- **Local Services:** book NWA services with escrow, reputation,
  agent-proposed scheduling with human confirmation.
- **Developer Platform:** scoped API/agent SDK design; custody/mainnet
  scopes do not exist to grant; revenue share in simulated credits.
- **Help & Human Support:** HOPE first, human escalation on request,
  high severity, or low confidence; transparent ticket timelines.

## Not done / needs Skyler's call
- Persistence for rooms/tickets/events (process-local today).
- Real LLM wiring for HOPE translate/summarize; WebSocket transport
  for live rooms; DH ratchet + prekeys for messaging.
- Frontend screens for each area.
