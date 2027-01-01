/**
 * Complete-product depth for all 32 areas.
 *
 * Every area carries: a real user workflow, backend domain module,
 * permissions, notifications, mobile considerations, measurable quality
 * metric, definition of done, and honest status
 * (implemented / tested / deployed / operational are different things).
 * Priority: signature trio (HOPE, SkyCommunity+SkyChat, SkySchool),
 * shop, identity, money, agents — then the rest in waves.
 */

export type AreaStatus = { implemented: string; tested: string; deployed: string; operational: string };
export type AreaDepth = {
  id: string; label: string; wave: 1 | 2 | 3;
  workflow: string; backend: string; permissions: string;
  notifications: string; mobile: string; qualityMetric: string;
  definitionOfDone: string; status: AreaStatus;
};

const domainStatus = (module: string): AreaStatus => ({
  implemented: `domain logic in ${module}`,
  tested: "shared vitest suites (see PR evidence)",
  deployed: "no — stacked PRs unmerged; Skyler reviews/merges",
  operational: "no — needs merge, staging verification, production approval",
});

const dod = "Frontend mobile+desktop, backend, schema/migrations where state persists, auth+permissions enforced, validation+error recovery, loading/empty/success states, unit+integration tests, e2e main journey, security/privacy review, docs/support, staging verification before production.";

function area(partial: Omit<AreaDepth, "definitionOfDone" | "status"> & { module: string }): AreaDepth {
  const { module, ...rest } = partial;
  return { ...rest, definitionOfDone: dod, status: domainStatus(module) };
}

export const AREA_DEPTH: AreaDepth[] = [
  area({ id: "hope", label: "HOPE AI (signature)", wave: 1, module: "shared/frontier.ts + super-app.ts", workflow: "Ask -> HOPE answers with sources/memory consent -> next-best-action -> approve tool use", backend: "Memory export/delete, routing policy, usage budgets, eval hooks", permissions: "User-owned memory; tool use needs approval; agent labeled", notifications: "Daily brief, approval requests, quiet hours", mobile: "Voice + text, on-device routing for sensitive tasks", qualityMetric: "AI task completion rate; hallucination eval pass rate" }),
  area({ id: "social", label: "SkyCommunity (signature)", wave: 1, module: "shared/expansion-areas.ts", workflow: "Profile -> follow/join -> post with attachments -> react/comment -> discover local", backend: "Feed controls, attachments, creator shelves, moderation hooks", permissions: "Privacy settings, personhood badges, labeled agents", notifications: "Replies, mentions, community events; user-controlled", mobile: "Faces-first feed, stories, offline drafts", qualityMetric: "Weekly active community members; report resolution time" }),
  area({ id: "messaging", label: "SkyChat (signature)", wave: 1, module: "shared/expansion-areas.ts + sky-gaming-frontier.ts", workflow: "Open chat -> presence/typing -> send/react/thread -> HOPE summarize/translate -> call", backend: "Forward-secret ratchet design, rooms, receipts, block/report", permissions: "Personhood chat gate, blocking, private by default", notifications: "Push with quiet hours; read receipts user-controlled", mobile: "Offline queue, voice notes with transcripts", qualityMetric: "Message delivery success rate; median latency" }),
  area({ id: "sky-school", label: "Sky School (signature)", wave: 1, module: "shared/super-app.ts", workflow: "Pick path -> lesson -> quiz -> HOPE tutor -> certificate credential", backend: "Skill tree, adaptive next lesson, certificates, instructor analytics design", permissions: "Student/instructor roles; kid-safe classes", notifications: "Streak grace reminders, assignment feedback", mobile: "Offline downloads, 10-minute lessons", qualityMetric: "Learning completion rate; certificate verification count" }),
  area({ id: "shop", label: "Shop (front door)", wave: 1, module: "shared/unified-shop.ts", workflow: "Search -> filter -> cart -> one checkout -> entitlements land in rooms", backend: "Unified catalog/cart/checkout, fee+charity split, refunds in credits", permissions: "Buyer/seller roles; spending caps/cooldowns", notifications: "Order, entitlement, quest-deal alerts", mobile: "Search-first, one-tap cart, karma on cards", qualityMetric: "Checkout completion; search success rate" }),
  area({ id: "identity", label: "Identity & ZK Privacy", wave: 1, module: "shared/frontier.ts + sky-gaming-frontier.ts", workflow: "Passkey/PGP -> personhood -> credentials -> selective disclosure -> recovery", backend: "Commitments+nullifiers, predicate proofs, reputation passport", permissions: "Holder-controlled disclosure; social recovery 2-of-3", notifications: "New session/device, recovery attempts", mobile: "Passkey-first; biometric unlock where available", qualityMetric: "Account recovery success; duplicate-account rate" }),
  area({ id: "money", label: "Money / Wallet", wave: 1, module: "shared/living-ecosystem.ts", workflow: "See balance -> send/escrow -> goal round-up -> ledger receipt", backend: "One balance/ledger, goals, transparent accounting; simulated only", permissions: "Session keys with caps for agents; human approval over threshold", notifications: "Receipts, goal milestones, security alerts", mobile: "Calm one-screen balance; risk controls one tap away", qualityMetric: "Ledger reconciliation accuracy; dispute rate" }),
  area({ id: "agents", label: "Agents Console", wave: 1, module: "shared/agent-runtime.ts", workflow: "Assign task -> routine runs autonomously -> critical waits approval -> audit receipt", backend: "Tiered autonomy, kill switches, rate/cost limits, mock brain", permissions: "Scoped tool allowlists; real funds disabled by default", notifications: "Approval queue, away reports", mobile: "Mission control cards; approve/reject in one tap", qualityMetric: "Task completion; approval latency; audit coverage" }),
  area({ id: "overview", label: "Overview / Home", wave: 1, module: "shared/super-app.ts", workflow: "Open -> HOPE brief -> daily loop -> next best action", backend: "Overview state, shelves, progression spine", permissions: "Personalized only with consent", notifications: "One daily brief, not spam", mobile: "Five-second glance; streak/quests/co-op", qualityMetric: "Daily-loop completion; 7-day retention" }),
  area({ id: "agent-economy", label: "Agent Economy & Escrow", wave: 2, module: "shared/frontier.ts + sky-gaming-frontier.ts", workflow: "Hire -> escrow credits -> deliver -> release/dispute -> reputation updates", backend: "Escrow state machine, arbitration split, reputation v2, treasury policy sim", permissions: "Caps + approval thresholds; labeled agents", notifications: "Delivery, dispute, release events", mobile: "Escrow status cards", qualityMetric: "Escrow completion rate; dispute resolution time" }),
  area({ id: "living-economy", label: "Living Economy", wave: 2, module: "shared/living-ecosystem.ts", workflow: "Earn -> spend -> give -> hire -> vote; watch circulation health", backend: "Utility circulation, supply reconciliation, health meter", permissions: "Transparent aggregates; no individual exposure", notifications: "Co-op goal milestones", mobile: "Health meter + ticker", qualityMetric: "Utility circulation per active user" }),
  area({ id: "marketplace", label: "SkyMarket", wave: 2, module: "shared/unified-shop.ts + feature-blueprint.ts", workflow: "List -> review/scam scan -> escrow checkout -> fulfill -> dispute if needed", backend: "Seller trust, order state machine, commission accounting; payments disabled until verified", permissions: "Seller verification, buyer protection", notifications: "Orders, shipping, disputes", mobile: "Comparisons, variants, saved items", qualityMetric: "Marketplace conversion; fraud rate" }),
  area({ id: "charity", label: "HOPE Impact / Charity", wave: 1, module: "shared/frontier.ts + super-app.ts", workflow: "Pick verified campaign -> give credits -> journey timeline -> receipt -> impact summary", backend: "Hash-chained transparency log, matching, fraud review", permissions: "Verified orgs only; donor privacy", notifications: "Milestone + matching events", mobile: "Impact counters, one-tap give", qualityMetric: "Charity credits delivered; verification coverage" }),
  area({ id: "governance", label: "Governance / DAO", wave: 2, module: "shared/frontier.ts + super-app.ts", workflow: "Read plain-language proposal -> simulate treasury effect -> vote anti-whale -> outcome", backend: "Quadratic capped tally, proposal simulator", permissions: "Personhood one-voice; delegation transparent", notifications: "Proposal open/close, outcome", mobile: "Civic streaks; vote in under a minute", qualityMetric: "Voter turnout; whale concentration" }),
  area({ id: "decentralized", label: "Decentralized & Federation", wave: 3, module: "shared/technology.ts", workflow: "Export identity/content -> federate -> verify content ids -> defederate if needed", backend: "ActivityPub shapes, content-addressed ids, portability/CSV", permissions: "User-owned graph; instance controls", notifications: "Relay/federation health", mobile: "Portability export in settings", qualityMetric: "Export success; relay delivery rate" }),
  area({ id: "trust-safety", label: "Trust & Safety", wave: 1, module: "shared/feature-blueprint.ts + sky-gaming-frontier.ts", workflow: "Report -> queue -> action with log -> appeal -> SLA-tracked resolution", backend: "Moderation logs, scam/bot/anti-cheat signals, appeals", permissions: "Moderator roles; no automatic bans from heuristics", notifications: "Report status, appeal outcome", mobile: "Report in two taps from anywhere", qualityMetric: "Appeal SLA; false-action rate" }),
  area({ id: "daily-play", label: "Daily & Play / Rewards", wave: 1, module: "shared/engagement-plus.ts + delight.ts", workflow: "Daily quests -> grace streak -> festival/co-op -> chosen utility drop", backend: "Quests, badges, leaderboards by contribution, combos", permissions: "Karma never bought; notification controls", notifications: "Quest/streak with quiet hours", mobile: "Celebration motion with reduced-motion respect", qualityMetric: "Quest completion; streak retention without punishment" }),
  area({ id: "paper-trading", label: "Paper-Trading AI", wave: 2, module: "shared/paper-trading.ts", workflow: "Pick strategy -> explained signal -> advisor veto/shrink -> paper fill -> league score", backend: "Strategies, fees/slippage, kill switch, backtest, hard paper-only guard", permissions: "No live trading; no exchange keys", notifications: "Daily-loss kill switch alerts", mobile: "Calm charts; risk first", qualityMetric: "Calibration; rule-break rate" }),
  area({ id: "investors", label: "Investors Value & Rarity Monitor", wave: 2, module: "shared/expansion-areas.ts + sky-gaming-frontier.ts", workflow: "Open monitor -> real operational metrics -> rarity supply/concentration -> milestones", backend: "No valuation/return fields by construction; verifiable rarity proofs", permissions: "Public transparency; aggregate only", notifications: "Milestone shipped alerts", mobile: "Trust dashboard cards", qualityMetric: "Metric freshness; supply proof verification" }),
  area({ id: "creator-studio", label: "Creator Studio", wave: 2, module: "shared/expansion-areas.ts + sky-gaming-frontier.ts", workflow: "Draft -> schedule -> publish -> analytics -> revenue split in credits", backend: "Drafts/revisions design, media library, copyright workflow, creator games", permissions: "Creator owns work; review before listing", notifications: "Comments, sales, jam deadlines", mobile: "Capture-to-publish in minutes", qualityMetric: "Creator retention; publish completion" }),
  area({ id: "events-local", label: "Events & Local", wave: 2, module: "shared/expansion-areas.ts + outside-box.ts", workflow: "Browse Fayetteville pins -> RSVP/ticket credits -> personhood check-in -> karma", backend: "Living city map, capacity, check-in privacy", permissions: "Exact live location never broadcast", notifications: "Event reminders, safety notices", mobile: "Map-first; offline event pass", qualityMetric: "RSVP-to-check-in rate" }),
  area({ id: "jobs-gigs", label: "Jobs & Gigs", wave: 2, module: "shared/expansion-areas.ts", workflow: "Post gig -> match human/agent by skills+reputation -> escrow -> deliver -> review", backend: "Gig matching, skill credentials from SkySchool", permissions: "Escrow protection; labeled agents", notifications: "Matches, delivery, payment-in-credits", mobile: "One-tap apply with passport", qualityMetric: "Gig completion; time-to-match" }),
  area({ id: "health-habits", label: "Health & Habits", wave: 3, module: "shared/expansion-areas.ts", workflow: "Set habit -> private tracking -> ZK band proof -> challenge with friends", backend: "Band-only streak proofs; raw health data stays private", permissions: "Private by default; selective disclosure", notifications: "Gentle reminders; grace days", mobile: "Wearable-friendly; low-power", qualityMetric: "Habit streak retention; privacy incidents zero" }),
  area({ id: "family-kids", label: "Family & Kids", wave: 2, module: "shared/expansion-areas.ts + sky-gaming-frontier.ts", workflow: "Parent setup -> kid-safe quests/games -> family karma pool -> capped allowance", backend: "No public kid profiles; hard allowance cap; parental controls", permissions: "Parent controls everything; chat off by default for under-13", notifications: "Parent summaries; milestone letters", mobile: "Big touch targets; dad mode", qualityMetric: "Family retention; safety incidents zero" }),
  area({ id: "games", label: "SkyGaming", wave: 2, module: "shared/sky-gaming-frontier.ts + outside-box.ts", workflow: "Pick game -> fair matchmaking -> play -> HOPE coach/replay -> karma/collectible", backend: "Chess universe, strategy, word, co-op, creator games, anti-cheat", permissions: "Personhood rated play; parental controls; zero gambling", notifications: "Tournament, league, boss-battle alerts", mobile: "Blitz-friendly; spectator PiP", qualityMetric: "Match completion; anti-cheat false-positive rate" }),
  area({ id: "media-skylive", label: "Media, Music & SkyLive", wave: 2, module: "shared/sky-live.ts", workflow: "Go live -> co-hosts/guests -> chat/polls/Q&A -> replay chapters/clips -> analytics", backend: "WebRTC+HLS design, ABR/simulcast, telethons, health, safety", permissions: "Stream-key protection, raid protection, copyright appeals", notifications: "Go-live, scheduled reminders", mobile: "Low-power audio, PiP, captions/translation", qualityMetric: "Stream health score; chat safety; replay completion" }),
  area({ id: "local-services", label: "Local Services", wave: 3, module: "shared/expansion-areas.ts", workflow: "Find NWA service -> book -> escrow credits -> agent scheduling -> review", backend: "Reputation, escrow, scheduling negotiation", permissions: "Verified providers; dispute path", notifications: "Booking, reminders, completion", mobile: "Map + one-tap rebook", qualityMetric: "Booking completion; provider rating" }),
  area({ id: "developer-platform", label: "Developer Platform", wave: 3, module: "shared/expansion-areas.ts", workflow: "Register app -> scoped API/agent SDK -> review -> directory listing -> revenue share", backend: "Custody/mainnet scopes do not exist; sandbox first", permissions: "Least-privilege scopes; user approval per app", notifications: "Review status, usage alerts", mobile: "Docs + keys management", qualityMetric: "Apps shipped; API error rate" }),
  area({ id: "help-support", label: "Help & Human Support", wave: 1, module: "shared/expansion-areas.ts", workflow: "Ask HOPE -> confidence routing -> human when needed -> transparent ticket -> resolution", backend: "Support routing, SLA, community helpers earn karma", permissions: "Human escalation always available", notifications: "Ticket status updates", mobile: "Help from every screen", qualityMetric: "Support resolution time; satisfaction" }),
  area({ id: "technology", label: "Technology Layer", wave: 1, module: "shared/technology.ts + sky-gaming-frontier.ts", workflow: "Invisible: realtime, offline sync, routing, receipts, recommendations user-controlled", backend: "Presence, sync, session keys, verifiable receipts, personhood v2, export", permissions: "Privacy routing visible; data portability", notifications: "Push quiet hours; status alerts", mobile: "Offline-first; low-power mode", qualityMetric: "Core Web Vitals; sync success; uptime" }),
  area({ id: "operator-console", label: "Operator Console", wave: 1, module: "shared/feature-blueprint.ts + sky-live.ts", workflow: "Monitor health -> queues/appeals -> feature flags -> audit -> incident response", backend: "Roles, flags, supplier accounting, orders/refunds, sessions/MFA, infra", permissions: "Operator-only; every action audit-logged", notifications: "Incident + queue alerts", mobile: "On-call triage cards", qualityMetric: "Incident MTTR; audit coverage" }),
  area({ id: "story-roadmap", label: "Story, Roadmap & Scope Lock", wave: 1, module: "docs/company + SCOPE_LOCK.md", workflow: "Read brand story -> business/legal/launch -> waves/scorecard -> waitlist/founding members", backend: "Scope-lock change control; honest status labels", permissions: "Skyler approval for new scope", notifications: "Milestone announcements", mobile: "Story-first onboarding", qualityMetric: "Waitlist conversion; scorecard trend (measured, not claimed)" }),
];

export function areasByWave(wave: 1 | 2 | 3) {
  return AREA_DEPTH.filter((a) => a.wave === wave);
}

export function depthAudit() {
  const missing = AREA_DEPTH.filter((a) => !a.workflow || !a.backend || !a.permissions || !a.notifications || !a.mobile || !a.qualityMetric || !a.definitionOfDone);
  return {
    totalAreas: AREA_DEPTH.length,
    wave1: areasByWave(1).length, wave2: areasByWave(2).length, wave3: areasByWave(3).length,
    completeDepth: AREA_DEPTH.length - missing.length,
    missing: missing.map((a) => a.id),
    honestStatus: "Implemented+tested domain logic in stacked PRs; deployed/operational only after Skyler merges and staging/production verification.",
  };
}

export function permissionCheck(input: { role: "member" | "creator" | "moderator" | "operator" | "agent" | "kid"; action: string }) {
  const rules: Record<string, string[]> = {
    member: ["post", "chat", "play", "learn", "give", "vote", "shop"],
    creator: ["post", "chat", "play", "learn", "give", "vote", "shop", "publish", "go-live", "list-game"],
    moderator: ["post", "chat", "moderate", "appeal-review"],
    operator: ["moderate", "feature-flags", "incident", "audit"],
    agent: ["draft", "summarize", "teammate", "commentate"], // labeled, capped, approval for consequential
    kid: ["learn", "play-kid-safe", "family-quests"],
  };
  const allowed = (rules[input.role] ?? []).includes(input.action);
  return {
    allowed,
    reason: allowed ? "ok" : `${input.role} cannot ${input.action}; request approval or a higher role.`,
    agentNote: input.role === "agent" ? "Agents never move real money, ban permanently, or post out-of-scope without human approval." : null,
  };
}
