# Skycoin4444 Architecture: One Front Door, Five Hubs, Five Rooms

**Front door: the Shop.** One catalog, search, cart, and checkout
(`shared/unified-shop.ts`) spanning marketplace goods, Sky School
courses, agent services, HOPE AI plans, charity bundles, and
collectibles, in simulated/testnet credits.

**Rooms behind the shop** (distinct experiences, not flattened):
Social, Sky School, Charity, Governance, and the Shop itself.

**Consolidated infrastructure hubs** (`shared/hubs.ts`, a facade over
the existing domain modules — existing APIs keep working):

| Hub | Consolidates | Backed by |
| --- | --- | --- |
| Identity | PGP, passkeys (roadmap), ZK-style credentials, personhood, reputation = one ID | `shared/frontier.ts`, `server/_core/pgp-auth.ts` |
| Money | Wallet, paper trading, treasury, prediction markets, escrow = one balance/ledger | `shared/living-ecosystem.ts`, `shared/paper-trading.ts`, `shared/frontier.ts` |
| Agents | HOPE, specialists, agent marketplace, escrow/reputation = one workforce console | `shared/agent-runtime.ts` |
| Trust & Safety | Moderation, scam/bot detection, appeals, transparent hash-chained logs | `shared/frontier.ts` |
| Rewards | Karma, badges, quests, streaks, leaderboards = one progression system | `shared/engagement-plus.ts`, `shared/engagement.ts` |

tRPC surface: `paperAgents.shop`, `paperAgents.paperTrading`,
`paperAgents.agents`, `paperAgents.economy`, `paperAgents.engagement`,
`paperAgents.hubs` (architecture + console views). State is
process-local in this layer; persistence follows the existing DB
migration approach as a follow-up.

Hard limits: simulated/testnet only, no real payments/funds/mainnet,
tiered autonomy with human approval for critical actions, no
manipulation or dark patterns. See PAPER_TRADING_AND_AGENTS.md and
FRONTIER_ROADMAP.md.
