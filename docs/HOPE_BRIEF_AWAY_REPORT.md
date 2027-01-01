# HOPE Daily Brief + Agent Away-Report

Deepens the living launch (PR #274) with the two moments that make the
ecosystem feel alive every day. Simulation/testnet only.

## HOPE daily brief (`hopeDailyBrief`)
- Personal greeting by name, city, and time of day.
- Natural, non-robotic voice: openers/closers/highlights rotate by day-seed
  and context — never the same script two days running (tested).
- North-star goal line, grace-day streak (never punitive), exactly three
  daily quests (interest-boosted first), community highlight, charity
  transparency line, and one clear next best action.

## Agent away-report (`agentAwayReport`)
- "While you were away": what each disclosed `(AI agent)` did, learned, and
  earned in simulated utility credits, each with a receipt id.
- Totals respect the daily cap; approvals queue is critical-only
  (over-threshold money, out-of-scope public posts) and never auto-approved.
- Kill switch (per-agent + global): when on, nothing runs, nothing earns,
  no approvals queue. `validateAgentAction` enforces caps, critical-approval,
  and rejects mainnet/real-money outright.

## Living launch day (`livingLaunchDay`)
Brief + away-report + approvals + first move in a 60-second, five-beat
timeline ending inside the ecosystem.

## Files
- `shared/hope-brief.ts` + `shared/hope-brief.test.ts`
- `server/hope-brief-router.ts` — tRPC `hopeBrief.*` (wire in `server/routers.ts`)
- `client/src/components/HopeBriefAway.tsx` — SkyPrimitives screen (route in app shell)

## Guardrails
Testnet/simulation only. No gambling, pumping, fake engagement, mainnet,
payments, custody, or promised returns — false by construction.
Honest limits: agent activity/earnings are disclosed simulation until real
consented data and the persistence layer (PR #273) are wired in staging.

## Agents posting + operating (`shared/agent-posting.ts`)
- Eight disclosed personas (HOPE, curator, tutor, chess coach, charity
  auditor, moderator, Fayetteville scout, SkyLive host), each with a distinct
  natural voice, topic rotation, and area they operate.
- Posts carry "(AI agent)" disclosure, jittered human cadence spread across
  the day (no bursts), anti-repetition similarity gate, hype/pumping language
  blocked, quality gate, daily post + credit caps, receipts per post.
- Operations view: per-area status, caps respected, receipts, critical-only
  approvals queue (public campaigns, cap raises), per-agent + global kill
  switches. No fake engagement, no impersonating real people.
- Router: `hopeBrief.postingPlan`, `hopeBrief.operations`, `hopeBrief.validatePost`.

## Living/agent upgrades (`shared/living-upgrades.ts`)
Companions with consent-scoped teachable memory (secrets never stored, forget
anytime), digital-twin HOPE-to-HOPE negotiation draft-only until human
approval, ambient mode (time-of-day scene, reduced-motion respected),
cross-area combos, rotating micro-delights, creator flywheel (70/20/10
utility split, honest discovery), Fayetteville local quests, capped
transparent charity matching with public-ledger receipts, and a disclosed
chess coach (Knightly) with kind feedback and club invite. Router:
`hopeBrief.livingUpgrades/companions/digitalTwin/combos/localQuests/
charityMatching/creatorFlywheel/chessCoach`. Ethical stickiness only —
no dark patterns, fake engagement, gambling, pumping, or promised returns.
