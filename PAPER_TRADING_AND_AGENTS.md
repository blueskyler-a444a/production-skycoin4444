# Paper-Trading Automation & Ecosystem Agents

Simulated money only. Nothing in this layer places real orders, moves real
money/tokens, posts publicly, or moderates punitively without a human.

## Paper trading (`shared/paper-trading.ts`)

- Strategies: SMA crossover and momentum, both transparent and rule-based.
- AI advisor interface (`PaperAdvisor`): an LLM can explain/score a signal,
  shrink size, or veto. It cannot create a trade from a hold, upsize beyond
  the risk cap, or bypass risk controls. `mockAdvisor` is deterministic and
  needs no keys.
- Simulated portfolio: cash, positions with average cost, fees + slippage
  (bps), realized/total P&L, peak equity and max drawdown.
- Risk controls on every order: symbol allowlist, max position % of equity,
  stop-loss exits, and a daily-loss kill switch that halts new buys
  (de-risking sells still allowed).
- Paper-only guard: `assertPaperOnly` hard-fails on `mode != "paper"`,
  live/mainnet venues, or any credential-shaped config key.
- Audit log: every fill, rejection, stop-loss, and kill-switch event.
- Backtest: signals from closes up to bar *i*, fills at bar *i+1* (no
  lookahead), over real history you pass in or the seeded simulated series.

tRPC (`paperAgents.paperTrading`): `status`, `backtest` (public);
`step`, `reset` (authenticated). State is process-local and resets on
restart, like other modules in this repo.

## Ecosystem agents (`shared/agent-runtime.ts`)

Six specialists — HOPE Concierge, Marketplace Curator, Trust & Safety
Assistant, Sky School Tutor, Charity Transparency Auditor, Paper-Trading
Analyst — each with an explicit tool allowlist.

- Tool risk tiers: `read` and `draft` execute; `consequential` (publish a
  post, apply a moderation action) stops at **pending human approval**;
  `forbidden` (move real funds) refuses for every agent, always.
- Per-agent and global kill switches; per-agent hourly rate and daily cost
  limits; full audit log of proposals, executions, refusals, approvals.
- Deterministic mock brain by default; a real LLM plugs in behind the
  `AgentBrain` interface and its output is still only a proposal that
  passes through the same permission/approval gates.

tRPC (`paperAgents.agents`): `list` (public); `runTask`, `decide`,
`killSwitch` (authenticated).

## Tiered autonomy

Routine actions inside caps run without a human: paper fills, posts on
approved topics, soft moderation (flag/hide spam, reversible via undo),
and simulated/testnet transfers up to the configured cap (default 100
credits). Critical actions block pending approval: transfers above cap,
punitive moderation/bans, off-scope posts, irreversible actions.
Real-fund/mainnet movement is disabled by default; enabling it in policy
still routes every such action to human approval, and no real keys are
wired anywhere in this code.

## Living ecosystem (`shared/living-ecosystem.ts`)

Agent personas with distinct voices, jittered posting cadence, topic
rotation, anti-repetition/quality review, and mandatory "(AI agent)"
disclosure. No impersonation, fake engagement, or spam bursts.

Utility economy simulation: SKY444T testnet credits flow for marketplace
sales (10% fee split treasury/charity/burn), Sky School courses, HOPE AI
metering, charity pledges with treasury matching, and good-karma rewards
paid from treasury (no silent minting). Supply always reconciles:
balances + treasury + burned = issued. Demand is modeled from utility
only — no price pumping, wash trading, or manipulative promotion.
Dashboard: `paperAgents.economy.dashboard`.

## Future testnet stage (not implemented)

A testnet venue adapter would replace the simulated fill inside
`executePaperOrder`, behind the same risk gate and paper-only guard
extended to accept testnet venues only (Sepolia is already allowlisted in
the guard). Live/mainnet trading would require a separate, explicitly
reviewed design and is intentionally absent.
