/**
 * Skycoin4444 super-app: the 17 areas, upgraded.
 *
 * One identity, one balance, one karma, one HOPE guide across:
 * Overview, Shop, HOPE AI, Identity & ZK, Money, Paper Trading,
 * Agents Console, Agent Economy, Living Economy, Social, Marketplace,
 * Sky School, Charity, Governance, Decentralized/Federation,
 * Trust & Safety, Daily & Play/Rewards.
 *
 * Every function here is deterministic, pure, and simulated/testnet
 * only: no real money, payments, custody, minting, transfers, live
 * trading, or price claims. Engagement is ethical by construction:
 * contribution beats spending, karma is never bought, rewards are
 * chosen (never gambled), streaks have grace, and caps/cooldowns in
 * engagement-plus.ts still apply on top of anything computed here.
 */
import { contentId, daoTally, scamScore } from "./frontier";
import { UNIFIED_CATALOG, type ShopItem } from "./unified-shop";

export const SUPER_APP_AREAS = [
  { id: "overview", label: "Overview / Home", quality: "HOPE brief, one-glance dashboard, zero clutter", use: "Whole-ecosystem status in five seconds", fun: "Streak, quests, festival, live agent ticker" },
  { id: "shop", label: "Shop (front door)", quality: "Search-first, instant filters, one-tap cart", use: "Everything purchasable in one place", fun: "Karma on cards, quest deals, personalized shelves" },
  { id: "hope", label: "HOPE AI", quality: "Fast, personal, memory only with consent", use: "Concierge, tutor, analyst, next-best-action guide", fun: "Personality and proactive briefs" },
  { id: "identity", label: "Identity & ZK Privacy", quality: "Passkeys, social recovery, visible trust credentials", use: "Prove claims without revealing who you are", fun: "Reputation ring, personhood badge, collectible credentials" },
  { id: "money", label: "Money / Wallet", quality: "Calm, one balance, one ledger", use: "Send, receive, escrow, fees explained", fun: "Savings goals and charity round-ups" },
  { id: "paper-trading", label: "Paper-Trading AI", quality: "Explained signals, honest fees/slippage, kill switch near", use: "Learn markets risk-free, backtest strategies", fun: "Strategy leagues and calibration scores" },
  { id: "agents", label: "Agents Console", quality: "Mission control, status lights, approval queue first", use: "AI workforce inside policy caps", fun: "Human-sentence activity stream" },
  { id: "agent-economy", label: "Agent Economy & Escrow", quality: "Milestone escrow, arbitration, audited reputation", use: "Agents and humans hire safely", fun: "Reputation races and leaderboards" },
  { id: "living-economy", label: "Living Economy", quality: "Transparent issuance/circulation/treasury/charity/burn", use: "See exactly how value flows", fun: "Co-op goals and economy health meter" },
  { id: "social", label: "Social", quality: "Faces-first, labeled agents, no doomscroll", use: "Local community, creators, groups", fun: "Challenges and co-op quests" },
  { id: "marketplace", label: "Marketplace", quality: "Seller reputation, scam scanner, escrow checkout", use: "Buy and sell with protection", fun: "Drops, collectibles, seller spotlights" },
  { id: "sky-school", label: "Sky School", quality: "Adaptive courses, visible skill tree, HOPE tutor", use: "Real skills, certificates as credentials", fun: "Streaks, levels, quiz battles" },
  { id: "charity", label: "Charity", quality: "Hash-chained transparency, journey timeline", use: "Give with confidence, matching events", fun: "Impact counters and giving goals" },
  { id: "governance", label: "Governance / DAO", quality: "Plain language, anti-whale weights visualized", use: "Real voice, treasury effect before voting", fun: "Proposal simulator, civic streaks" },
  { id: "decentralized", label: "Decentralized & Federation", quality: "Content-addressed storage, tamper detection", use: "Own your data, portable identity/content", fun: "Relay queue and federation explorer" },
  { id: "trust-safety", label: "Trust & Safety", quality: "Transparent logs, appeals with SLA, detection", use: "Safety you can audit", fun: "Safety score, guardian badges" },
  { id: "daily-play", label: "Daily & Play / Rewards", quality: "One progression spine, karma never bought", use: "Quests that teach the ecosystem by doing", fun: "Festivals, badges, chosen utility drops" },
] as const;

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const round2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- 1. Overview / Home ---------- */

export type OverviewState = {
  name: string;
  streak: number;
  graceDays: number;
  questsDone: number;
  questsTotal: number;
  karma: number;
  balanceCredits: number;
  coopPct: number;
  festivalName?: string | null;
  agentEvents: Array<{ agent: string; text: string; at: number }>;
};

/** Five-second home screen: brief line, stat cards, next action, ticker. */
export function overviewHome(s: OverviewState) {
  const questsLeft = Math.max(0, s.questsTotal - s.questsDone);
  const nextAction =
    questsLeft > 0
      ? { label: `Finish ${questsLeft} quest${questsLeft === 1 ? "" : "s"}`, destination: "daily-play", reason: "Small wins keep the streak alive." }
      : s.coopPct < 100
        ? { label: "Push the co-op goal", destination: "living-economy", reason: "The community is close." }
        : { label: "Browse your shop shelf", destination: "shop", reason: "Picked for your interests." };
  return {
    greeting: `Good to see you, ${s.name}.`,
    cards: [
      { id: "streak", label: "Streak", value: s.streak, note: s.graceDays > 0 ? `${s.graceDays} grace day${s.graceDays === 1 ? "" : "s"} in pocket` : "No grace days banked" },
      { id: "quests", label: "Quests today", value: `${s.questsDone}/${s.questsTotal}`, note: questsLeft === 0 ? "All done — nice." : `${questsLeft} to go` },
      { id: "karma", label: "Karma", value: s.karma, note: "Earned, never bought" },
      { id: "balance", label: "Balance (simulated credits)", value: s.balanceCredits, note: "One balance everywhere" },
      { id: "coop", label: "Co-op goal", value: `${Math.round(clamp01(s.coopPct / 100) * 100)}%`, note: s.festivalName ?? "Community goal" },
    ],
    nextAction,
    // Newest first, capped so home stays calm; agents always labeled.
    ticker: [...s.agentEvents].sort((a, b) => b.at - a.at).slice(0, 5).map((e) => ({ ...e, label: `${e.agent} (AI agent)` })),
  };
}

/* ---------- 2. Shop front door ---------- */

/** Karma shown on a card: earned for useful actions, never for spending more. */
export function karmaForItem(item: ShopItem): number {
  const base = item.category === "course" ? 15 : item.category === "charity-bundle" ? 20 : item.category === "agent-service" ? 8 : 5;
  return base + Math.round(clamp01(item.charityShare ?? 0) * 10);
}

export type Shelf = { id: string; title: string; items: Array<ShopItem & { karma: number; questDealCredits: number }> };

/**
 * Personalized shelves. Quest deals are a flat simulated-credit
 * discount (capped, never below 1 credit) for completing quests —
 * a thank-you, not a countdown-pressure tactic.
 */
export function personalizedShelves(input: {
  interests?: string[];
  questKindsDone?: string[];
  catalog?: ShopItem[];
  perShelf?: number;
}): Shelf[] {
  const catalog = input.catalog ?? UNIFIED_CATALOG;
  const interests = new Set((input.interests ?? []).map((t) => t.toLowerCase()));
  const dealKinds = new Set(input.questKindsDone ?? []);
  const perShelf = Math.max(1, Math.min(12, input.perShelf ?? 4));
  const decorate = (item: ShopItem) => {
    const questMatched =
      (dealKinds.has("learning") && item.category === "course") ||
      (dealKinds.has("charity") && item.category === "charity-bundle") ||
      (dealKinds.has("marketplace") && item.category === "marketplace") ||
      (dealKinds.has("agent-task") && item.category === "agent-service");
    const questDealCredits = questMatched ? Math.min(25, Math.max(0, item.priceCredits - 1)) : 0;
    return { ...item, karma: karmaForItem(item), questDealCredits };
  };
  const forYou = catalog
    .map((item) => ({ item, score: item.tags.filter((t) => interests.has(t.toLowerCase())).length }))
    .sort((a, b) => b.score - a.score || a.item.sku.localeCompare(b.item.sku))
    .slice(0, perShelf)
    .map(({ item }) => decorate(item));
  const local = catalog.filter((i) => i.tags.includes("local")).slice(0, perShelf).map(decorate);
  const giving = catalog.filter((i) => (i.charityShare ?? 0) > 0).slice(0, perShelf).map(decorate);
  return [
    { id: "for-you", title: "For you", items: forYou },
    { id: "local-makers", title: "New from local makers", items: local },
    { id: "giving", title: "Giving shelf", items: giving },
  ].filter((shelf) => shelf.items.length > 0);
}

/* ---------- 3. HOPE AI ---------- */

export type HopeMemoryConsent = { remember: boolean; shareAcrossAreas: boolean; proactiveBriefs: boolean };

/** Memory is opt-in per scope; nothing is remembered by default. */
export function hopeMayRemember(consent: HopeMemoryConsent, scope: "session" | "cross-area" | "proactive"): boolean {
  if (!consent.remember) return false;
  if (scope === "cross-area") return consent.shareAcrossAreas;
  if (scope === "proactive") return consent.proactiveBriefs;
  return true;
}

/** Ranked next-best-actions HOPE can offer, most helpful first. */
export function hopeNextActions(state: {
  questsLeft: number;
  approvalsWaiting: number;
  lessonReady: boolean;
  coopPct: number;
  streakAtRisk: boolean;
}): Array<{ label: string; destination: string; reason: string; priority: number }> {
  const actions: Array<{ label: string; destination: string; reason: string; priority: number }> = [];
  if (state.approvalsWaiting > 0) actions.push({ label: `Review ${state.approvalsWaiting} agent approval${state.approvalsWaiting === 1 ? "" : "s"}`, destination: "agents", reason: "Critical actions wait for you.", priority: 100 });
  if (state.streakAtRisk) actions.push({ label: "One quick quest saves your streak", destination: "daily-play", reason: "Grace days exist, but today is easy.", priority: 90 });
  if (state.questsLeft > 0) actions.push({ label: `Finish ${state.questsLeft} quest${state.questsLeft === 1 ? "" : "s"}`, destination: "daily-play", reason: "Karma and progress, five minutes.", priority: 70 });
  if (state.lessonReady) actions.push({ label: "Your next Sky School lesson is ready", destination: "sky-school", reason: "Adaptive path picked it for you.", priority: 60 });
  if (state.coopPct >= 80 && state.coopPct < 100) actions.push({ label: "Co-op goal is almost there", destination: "living-economy", reason: "One contribution could finish it.", priority: 50 });
  if (actions.length === 0) actions.push({ label: "Browse your shop shelf", destination: "shop", reason: "All caught up. Treat yourself or give.", priority: 10 });
  return actions.sort((a, b) => b.priority - a.priority);
}

/* ---------- 4. Identity & ZK ---------- */

/**
 * Social recovery design (implementation roadmap in FRONTIER_ROADMAP.md):
 * 2-of-3 guardian approval, timelock, and owner veto. This validates a
 * recovery attempt against that policy; it holds no keys.
 */
export function evaluateSocialRecovery(input: {
  guardians: string[];
  approvals: string[];
  requestedAt: number;
  now: number;
  ownerVetoed: boolean;
  timelockMs?: number;
}): { status: "pending" | "ready" | "vetoed" | "invalid"; approvalsNeeded: number; reason: string } {
  const guardians = [...new Set(input.guardians)];
  if (guardians.length !== 3) return { status: "invalid", approvalsNeeded: 2, reason: "Exactly 3 guardians required for 2-of-3 recovery." };
  const valid = [...new Set(input.approvals)].filter((a) => guardians.includes(a));
  if (input.ownerVetoed) return { status: "vetoed", approvalsNeeded: 2, reason: "Owner vetoed this recovery." };
  if (valid.length < 2) return { status: "pending", approvalsNeeded: 2 - valid.length, reason: "Waiting on guardian approvals." };
  const timelockMs = input.timelockMs ?? 48 * 60 * 60 * 1000;
  if (input.now - input.requestedAt < timelockMs) return { status: "pending", approvalsNeeded: 0, reason: "Approvals met; timelock still running so the owner can veto." };
  return { status: "ready", approvalsNeeded: 0, reason: "2-of-3 approvals and timelock satisfied." };
}

export function reputationBand(score01: number): { band: "new" | "building" | "trusted" | "pillar"; label: string } {
  const s = clamp01(score01);
  if (s >= 0.9) return { band: "pillar", label: "Community pillar" };
  if (s >= 0.7) return { band: "trusted", label: "Trusted" };
  if (s >= 0.45) return { band: "building", label: "Building trust" };
  return { band: "new", label: "New here" };
}

/** Passkey enrollment checklist state for the identity hub UI. */
export function passkeyChecklist(state: { hasPasskey: boolean; hasBackupPasskey: boolean; guardians: number; personhood: boolean }) {
  const steps = [
    { id: "passkey", label: "Create a passkey", done: state.hasPasskey },
    { id: "backup", label: "Add a backup passkey", done: state.hasBackupPasskey },
    { id: "guardians", label: "Choose 3 recovery guardians", done: state.guardians >= 3 },
    { id: "personhood", label: "Claim proof-of-personhood", done: state.personhood },
  ];
  return { steps, complete: steps.every((s) => s.done), pct: Math.round((steps.filter((s) => s.done).length / steps.length) * 100) };
}

/* ---------- 5. Money / Wallet ---------- */

export function savingsGoal(input: { saved: number; target: number; weeklyContribution: number }) {
  const target = Math.max(1, input.target);
  const saved = Math.max(0, input.saved);
  const remaining = Math.max(0, target - saved);
  const weeksLeft = remaining === 0 ? 0 : input.weeklyContribution > 0 ? Math.ceil(remaining / input.weeklyContribution) : null;
  return { pct: Math.round(clamp01(saved / target) * 100), remaining: round2(remaining), weeksLeft, reached: remaining === 0 };
}

/**
 * Charity round-up: opt-in only, capped per purchase and per day so
 * generosity never surprises anyone. Simulated credits.
 */
export function charityRoundUp(input: { amount: number; optedIn: boolean; capPerPurchase?: number; alreadyRoundedToday?: number; dailyCap?: number }) {
  if (!input.optedIn || !(input.amount > 0)) return { roundUp: 0, total: round2(Math.max(0, input.amount || 0)) };
  const toNext = Math.ceil(input.amount) - input.amount;
  const cap = Math.max(0, input.capPerPurchase ?? 1);
  const dailyRoom = Math.max(0, (input.dailyCap ?? 5) - (input.alreadyRoundedToday ?? 0));
  const roundUp = round2(Math.min(toNext === 0 ? 0 : toNext, cap, dailyRoom));
  return { roundUp, total: round2(input.amount + roundUp) };
}

/* ---------- 6. Paper Trading ---------- */

export type LeagueEntry = { userId: string; strategy: string; returnPct: number; maxDrawdownPct: number; trades: number };

/**
 * Strategy league ranked by risk-adjusted paper performance, so a
 * lucky gambler with huge drawdowns does not beat a steady learner.
 * Paper only; past simulated performance predicts nothing.
 */
export function strategyLeague(entries: LeagueEntry[]) {
  return entries
    .map((e) => ({
      ...e,
      score: round2(e.returnPct - 0.5 * Math.abs(e.maxDrawdownPct) + Math.min(2, e.trades / 25)),
      note: "Paper trading only — simulated, not financial advice.",
    }))
    .sort((a, b) => b.score - a.score || a.userId.localeCompare(b.userId));
}

/** Brier calibration: 0 = perfect forecasts, 0.25 = coin flip. Lower is better. */
export function calibrationScore(forecasts: Array<{ probability: number; happened: boolean }>): { brier: number; grade: string; count: number } {
  if (forecasts.length === 0) return { brier: 0.25, grade: "No forecasts yet", count: 0 };
  const brier = forecasts.reduce((sum, f) => sum + (clamp01(f.probability) - (f.happened ? 1 : 0)) ** 2, 0) / forecasts.length;
  const grade = brier <= 0.1 ? "Sharp" : brier <= 0.18 ? "Well calibrated" : brier <= 0.25 ? "Coin-flip territory" : "Overconfident — shrink your probabilities";
  return { brier: round2(brier * 1000) / 1000, grade, count: forecasts.length };
}

/* ---------- 7. Agents Console ---------- */

export type AgentConsoleEntry = { id: string; name: string; status: "working" | "idle" | "waiting-approval" | "killed"; tasksToday: number; approvalsWaiting: number };

export function agentsConsoleView(agents: AgentConsoleEntry[]) {
  const light = { working: "green", idle: "blue", "waiting-approval": "amber", killed: "red" } as const;
  return {
    roster: agents.map((a) => ({ ...a, light: light[a.status], label: `${a.name} (AI agent)` })),
    approvalsWaiting: agents.reduce((n, a) => n + a.approvalsWaiting, 0),
    workingNow: agents.filter((a) => a.status === "working").length,
    headline:
      agents.some((a) => a.approvalsWaiting > 0)
        ? "Your team needs a decision."
        : agents.some((a) => a.status === "working")
          ? "Your team is on it."
          : "Your team is ready when you are.",
  };
}

/** Approval queue: oldest and riskiest first, so nothing consequential rots. */
export function approvalQueue<T extends { id: string; requestedAt: number; risk: "routine" | "critical" }>(items: T[], now: number) {
  return [...items]
    .map((i) => ({ ...i, waitingMinutes: Math.max(0, Math.round((now - i.requestedAt) / 60000)) }))
    .sort((a, b) => (a.risk === b.risk ? a.requestedAt - b.requestedAt : a.risk === "critical" ? -1 : 1));
}

/* ---------- 8. Agent Economy & Escrow ---------- */

export type EscrowOutcome = { agentId: string; completed: number; disputed: number; refunded: number; earnedCredits: number };

/**
 * Reputation race: audited outcomes only. Earnings are shown for
 * transparency but do not buy rank; disputes and refunds cost more
 * than completions earn, so quality beats volume.
 */
export function reputationRace(outcomes: EscrowOutcome[]) {
  return outcomes
    .map((o) => {
      const total = o.completed + o.disputed + o.refunded;
      const score = total === 0 ? 0.5 : clamp01((o.completed - 1.5 * o.disputed - o.refunded) / total);
      return { agentId: o.agentId, score: round2(score), band: reputationBand(score).band, jobs: total, earnedCredits: o.earnedCredits };
    })
    .sort((a, b) => b.score - a.score || b.jobs - a.jobs || a.agentId.localeCompare(b.agentId));
}

/* ---------- 9. Living Economy ---------- */

export function economyHealth(input: {
  issued: number;
  circulating: number;
  treasury: number;
  charity: number;
  burned: number;
  activeUsers: number;
  coopPct: number;
}) {
  const issued = Math.max(1, input.issued);
  const reconciles = Math.abs(input.circulating + input.treasury + input.burned - input.issued) < 0.01;
  const circulation = clamp01(input.circulating / issued);
  const charityShare = clamp01(input.charity / issued);
  const score = Math.round(100 * clamp01(0.45 * circulation + 0.25 * Math.min(1, charityShare * 5) + 0.3 * clamp01(input.coopPct / 100)));
  return {
    score,
    grade: score >= 75 ? "Thriving" : score >= 50 ? "Healthy" : score >= 30 ? "Warming up" : "Needs love",
    reconciles,
    circulationPct: Math.round(circulation * 100),
    charitySharePct: Math.round(charityShare * 100),
    activeUsers: Math.max(0, input.activeUsers),
    note: "Utility-driven demand only. No pumping, wash trading, or fake engagement — ever.",
  };
}

/* ---------- 10. Social ---------- */

export type SocialPost = { id: string; author: string; authorIsAgent: boolean; hasPhoto: boolean; helpfulVotes: number; createdAt: number };

/**
 * Faces-first feed: people with photos surface, agents are labeled
 * and capped per author so the feed stays human, helpful beats loud.
 */
export function rankSocialFeed(posts: SocialPost[], now: number, perAuthorCap = 2) {
  const scored = posts
    .map((p) => {
      const ageHours = Math.max(0, (now - p.createdAt) / 3600000);
      const score = p.helpfulVotes * 2 + (p.hasPhoto ? 3 : 0) + (p.authorIsAgent ? 0 : 2) - Math.min(10, ageHours / 6);
      return { ...p, score: round2(score), authorLabel: p.authorIsAgent ? `${p.author} (AI agent)` : p.author };
    })
    .sort((a, b) => b.score - a.score || b.createdAt - a.createdAt);
  const counts = new Map<string, number>();
  return scored.filter((p) => {
    const n = (counts.get(p.author) ?? 0) + 1;
    counts.set(p.author, n);
    return n <= perAuthorCap;
  });
}

export function challengeProgress(input: { joined: number; completed: number; goal: number }) {
  const goal = Math.max(1, input.goal);
  return {
    pct: Math.round(clamp01(input.completed / goal) * 100),
    joined: Math.max(0, input.joined),
    completed: Math.max(0, input.completed),
    remaining: Math.max(0, goal - input.completed),
  };
}

/* ---------- 11. Marketplace ---------- */

export function sellerTrust(input: { fulfilled: number; disputes: number; refunds: number; avgResponseHours: number; accountAgeDays: number }) {
  const total = input.fulfilled + input.disputes + input.refunds;
  const fulfillment = total === 0 ? 0.5 : input.fulfilled / total;
  const responsiveness = clamp01(1 - Math.max(0, input.avgResponseHours - 4) / 68);
  const tenure = clamp01(input.accountAgeDays / 180);
  const score = clamp01(0.6 * fulfillment + 0.25 * responsiveness + 0.15 * tenure);
  return { score: round2(score), band: reputationBand(score).band, orders: total, escrowRecommended: score < 0.7 };
}

/** Listing risk combines scam-language heuristics with seller trust. */
export function listingRisk(input: { title: string; description: string; sellerScore01: number }) {
  const scam = scamScore(`${input.title} ${input.description}`);
  const risk = clamp01(0.7 * scam.score + 0.3 * (1 - clamp01(input.sellerScore01)));
  return {
    risk: round2(risk),
    action: risk >= 0.66 ? "hold-for-review" : risk >= 0.34 ? "show-warning" : "allow",
    reasons: scam.reasons,
  } as const;
}

/* ---------- 12. Sky School ---------- */

export type SkillNode = { id: string; title: string; requires: string[]; minutes: number };

export function skillTreeState(nodes: SkillNode[], completed: string[]) {
  const done = new Set(completed);
  return nodes.map((n) => ({
    ...n,
    status: done.has(n.id) ? "completed" : n.requires.every((r) => done.has(r)) ? "unlocked" : "locked",
    missing: n.requires.filter((r) => !done.has(r)),
  })) as Array<SkillNode & { status: "completed" | "unlocked" | "locked"; missing: string[] }>;
}

/** Adaptive next lesson: shortest unlocked node first (quick win), then depth. */
export function adaptiveNextLesson(nodes: SkillNode[], completed: string[]): SkillNode | null {
  const unlocked = skillTreeState(nodes, completed).filter((n) => n.status === "unlocked");
  if (unlocked.length === 0) return null;
  return [...unlocked].sort((a, b) => a.minutes - b.minutes || a.id.localeCompare(b.id))[0]!;
}

/** Certificate as a verifiable credential payload (commitment-style id). */
export function courseCertificate(input: { userId: string; courseId: string; completedAt: number; scorePct: number }) {
  const payload = `${input.userId}|${input.courseId}|${input.completedAt}|${Math.round(clamp01(input.scorePct / 100) * 100)}`;
  return {
    credentialId: contentId(payload),
    type: "sky-school-certificate",
    userId: input.userId,
    courseId: input.courseId,
    scorePct: Math.round(clamp01(input.scorePct / 100) * 100),
    note: "Selectively disclosable credential; verify via content id.",
  };
}

/* ---------- 13. Charity ---------- */

export type CharityStage = "pledged" | "matched" | "allocated" | "modeled-impact" | "reported";

export function charityJourney(input: { amount: number; matchMultiplier?: number; matchCap?: number; stage: CharityStage }) {
  const stages: CharityStage[] = ["pledged", "matched", "allocated", "modeled-impact", "reported"];
  const idx = stages.indexOf(input.stage);
  const amount = Math.max(0, input.amount);
  const matched = Math.min(amount * Math.max(0, (input.matchMultiplier ?? 1) - 1), Math.max(0, input.matchCap ?? amount));
  return {
    timeline: stages.map((stage, i) => ({ stage, done: i <= idx })),
    pledged: round2(amount),
    matched: round2(matched),
    totalModeled: round2(amount + matched),
    disclaimer: "Modeled impact in simulated credits; not a tax-deductible donation receipt.",
  };
}

/* ---------- 14. Governance / DAO ---------- */

/**
 * Anti-whale weight visualization. Matches daoTally exactly: weight is
 * sqrt(balance), capped — so the picture users see is the tally that
 * counts, and a whale's million counts for 100, not a million.
 */
export function antiWhaleWeights(votes: Array<{ voter: string; balance: number; support: boolean }>, cap = 100) {
  const tally = daoTally(votes, cap);
  const seen = new Set<string>();
  const rows = votes
    .filter((v) => (seen.has(v.voter) ? false : (seen.add(v.voter), true)))
    .map((v) => {
      const raw = Math.sqrt(Math.max(0, v.balance));
      return { voter: v.voter, balance: v.balance, support: v.support, weight: round2(Math.min(raw, cap)), capped: raw > cap };
    })
    .sort((a, b) => b.weight - a.weight);
  return { rows, ...tally, note: `Weight is the square root of balance, capped at ${cap} — whales cannot buy outcomes.` };
}

/** Simulate a proposal's treasury effect before anyone votes. */
export function proposalSimulator(input: { treasury: number; spend: number; days: number; dailyInflow: number }) {
  const treasury = Math.max(0, input.treasury);
  const spend = Math.max(0, input.spend);
  const afterSpend = treasury - spend;
  const projected = afterSpend + Math.max(0, input.dailyInflow) * Math.max(0, input.days);
  return {
    affordable: afterSpend >= 0,
    treasuryAfterSpend: round2(afterSpend),
    projectedTreasury: round2(projected),
    runwayDays: input.dailyInflow > 0 ? null : afterSpend > 0 ? Math.floor(afterSpend / Math.max(1, spend / Math.max(1, input.days))) : 0,
    warning: afterSpend < 0 ? "Spend exceeds treasury — proposal cannot execute as written." : projected < treasury * 0.25 ? "Treasury gets thin; consider a smaller spend." : null,
  };
}

export function plainLanguageProposal(input: { title: string; spend: number; purpose: string; days: number }): string {
  return `${input.title}: spend ${Math.max(0, input.spend)} simulated credits over ${Math.max(1, input.days)} days to ${input.purpose}. Vote yes if you want this funded, no if you do not. Anti-whale caps apply to every vote.`;
}

/* ---------- 15. Decentralized & Federation ---------- */

export type RelayItem = { id: string; fromInstance: string; kind: "post" | "follow" | "like"; receivedAt: number };

/** Federation relay queue with defederation: blocked instances never relay. */
export function relayQueue(items: RelayItem[], blockedInstances: string[], limit = 50) {
  const blocked = new Set(blockedInstances.map((i) => i.toLowerCase()));
  const accepted = items.filter((i) => !blocked.has(i.fromInstance.toLowerCase())).sort((a, b) => a.receivedAt - b.receivedAt);
  return {
    relay: accepted.slice(0, Math.max(0, limit)),
    droppedFromBlocked: items.length - accepted.length,
    backlog: Math.max(0, accepted.length - limit),
  };
}

/** Portable export manifest: content-addressed, verifiable anywhere. */
export function portabilityManifest(input: { userId: string; posts: string[]; credentials: string[] }) {
  const entries = [
    ...input.posts.map((p) => ({ kind: "post", id: contentId(p) })),
    ...input.credentials.map((c) => ({ kind: "credential", id: contentId(c) })),
  ];
  return { userId: input.userId, entries, manifestId: contentId(entries.map((e) => e.id).join("|")), note: "Take your identity and content to any compatible instance." };
}

/* ---------- 16. Trust & Safety ---------- */

export type Appeal = { id: string; openedAt: number; status: "open" | "upheld" | "overturned"; severity: "low" | "high" };

/** Appeals SLA: high severity 24h, low 72h; breaches surface first. */
export function appealSla(appeals: Appeal[], now: number) {
  const rows = appeals.map((a) => {
    const slaMs = (a.severity === "high" ? 24 : 72) * 3600000;
    const dueAt = a.openedAt + slaMs;
    return { ...a, dueAt, breached: a.status === "open" && now > dueAt, hoursLeft: Math.round((dueAt - now) / 360000) / 10 };
  });
  return {
    rows: rows.sort((a, b) => Number(b.breached) - Number(a.breached) || a.dueAt - b.dueAt),
    open: rows.filter((r) => r.status === "open").length,
    breached: rows.filter((r) => r.breached).length,
  };
}

export function safetyScore(input: { reportsUpheld: number; reportsTotal: number; appealsOverturned: number; appealsTotal: number }) {
  const precision = input.reportsTotal === 0 ? 1 : clamp01(input.reportsUpheld / input.reportsTotal);
  const fairness = input.appealsTotal === 0 ? 1 : clamp01(1 - input.appealsOverturned / input.appealsTotal);
  const score = Math.round(100 * clamp01(0.6 * precision + 0.4 * fairness));
  return { score, grade: score >= 85 ? "Guardian-grade" : score >= 65 ? "Solid" : "Needs review" };
}

/* ---------- 17. Daily & Play / Rewards ---------- */

/** Level curve: karma only, spending never levels you up. */
export function progression(karma: number) {
  const k = Math.max(0, Math.floor(karma));
  const level = Math.floor(Math.sqrt(k / 50)) + 1;
  const currentFloor = 50 * (level - 1) ** 2;
  const nextFloor = 50 * level ** 2;
  return {
    karma: k,
    level,
    pctToNext: Math.round(clamp01((k - currentFloor) / Math.max(1, nextFloor - currentFloor)) * 100),
    karmaToNext: nextFloor - k,
    note: "Karma is earned by contribution. It is never sold.",
  };
}

export type UtilityDrop = { id: string; label: string; kind: "credits" | "karma" | "charity-match" | "lesson"; amount: number };

/**
 * Utility Drops: after a helpful action you CHOOSE one of three
 * useful rewards. Choice, not chance — no gambling mechanics.
 */
export function utilityDropChoices(seedKind: string): UtilityDrop[] {
  const pools: Record<string, UtilityDrop[]> = {
    learning: [
      { id: "drop-lesson", label: "Bonus mini-lesson", kind: "lesson", amount: 1 },
      { id: "drop-karma", label: "+10 karma", kind: "karma", amount: 10 },
      { id: "drop-credits", label: "+15 simulated credits", kind: "credits", amount: 15 },
    ],
    charity: [
      { id: "drop-match", label: "Match your next gift (capped)", kind: "charity-match", amount: 25 },
      { id: "drop-karma", label: "+10 karma", kind: "karma", amount: 10 },
      { id: "drop-credits", label: "+15 simulated credits", kind: "credits", amount: 15 },
    ],
  };
  return pools[seedKind] ?? [
    { id: "drop-karma", label: "+10 karma", kind: "karma", amount: 10 },
    { id: "drop-credits", label: "+15 simulated credits", kind: "credits", amount: 15 },
    { id: "drop-match", label: "Charity match credit (capped)", kind: "charity-match", amount: 25 },
  ];
}

export function festivalProgress(input: { name: string; points: number; milestones: number[] }) {
  const milestones = [...input.milestones].sort((a, b) => a - b);
  const reached = milestones.filter((m) => input.points >= m).length;
  const next = milestones.find((m) => input.points < m) ?? null;
  return {
    name: input.name,
    points: Math.max(0, input.points),
    milestonesReached: reached,
    milestonesTotal: milestones.length,
    nextMilestone: next,
    pointsToNext: next === null ? 0 : next - input.points,
  };
}
