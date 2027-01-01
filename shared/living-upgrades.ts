/**
 * Living/agent upgrades — companions, digital twin, ambient mode, combos,
 * micro-delights, creator flywheel, local quests, charity matching, chess
 * coach. Disclosed simulation, ethical stickiness only: consent-scoped
 * memory, approval-gated negotiation, caps everywhere, no dark patterns,
 * no gambling/pumping/fake engagement/mainnet/payments/custody.
 */
export const LIVING_UPGRADES_GUARDRAILS = {
  trustLabel: "simulation" as const,
  disclosedAgents: true,
  consentMemory: true,
  approvalGatedTwin: true,
  darkPatterns: false,
  gambling: false,
  pumping: false,
  fakeEngagement: false,
  mainnet: false,
  payments: false,
  custody: false,
  promisedReturns: false,
};

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const receiptId = (seed: string) => `rcpt_${hash(seed).toString(16).padStart(8, "0")}`;

/* ---------------- Agent companions (teachable, consent memory) ---------------- */
export interface Companion {
  id: string; name: string; agent: string; personality: string; area: string;
  memoryConsent: boolean; memories: string[]; bondLevel: number;
}
export function companions(input: { memoryConsent?: boolean; taught?: string[] } = {}): Companion[] {
  const consent = Boolean(input.memoryConsent);
  const base = [
    { id: "hope-companion", name: "HOPE", personality: "warm guide who remembers your goals", area: "HOPE" },
    { id: "chess-buddy", name: "Knightly", personality: "playful chess buddy, patient with blunders", area: "SkyGaming" },
    { id: "study-pal", name: "Sage", personality: "gentle study pal who quizzes kindly", area: "SkySchool" },
    { id: "local-guide", name: "Ozark", personality: "Fayetteville local guide, trail-and-Dickson savvy", area: "Events & Local" },
  ];
  return base.map((c, i) => ({
    ...c,
    agent: `${c.name} (AI agent)`,
    memoryConsent: consent,
    // Memory only ever stores with explicit consent; otherwise empty by construction.
    memories: consent ? (input.taught ?? []).slice(0, 5) : [],
    bondLevel: Math.min(10, 1 + i),
  }));
}
export function teachCompanion(c: Companion, fact: string): { ok: boolean; companion: Companion; reason?: string } {
  if (!c.memoryConsent) return { ok: false, companion: c, reason: "memory consent is off — nothing stored" };
  if (/password|seed phrase|private key|ssn|card number/i.test(fact)) {
    return { ok: false, companion: c, reason: "secrets are never stored in companion memory" };
  }
  return { ok: true, companion: { ...c, memories: [...c.memories, fact.slice(0, 200)].slice(-20) } };
}
export function forgetCompanionMemory(c: Companion): Companion {
  return { ...c, memories: [] };
}

/* ---------------- Digital twin (approval-gated negotiation) ---------------- */
export interface TwinNegotiation {
  id: string; twin: string; counterpart: string; topic: string;
  proposedTerms: string[]; status: "draft" | "needs_approval" | "approved" | "held";
  receiptId: string; note: string;
}
export function digitalTwinNegotiation(input: { topic?: string; humanApproved?: boolean; held?: boolean } = {}): TwinNegotiation {
  const topic = input.topic?.trim() || "creator collab terms";
  return {
    id: `twin_${hash(topic).toString(16).slice(0, 6)}`,
    twin: "Skyler's digital twin (AI agent)",
    counterpart: "Counterpart twin (AI agent)",
    topic,
    proposedTerms: [
      "Utility-credit split 70/20/10 (creator/treasury/charity), simulated",
      "One revision round included, then human review",
      "Either human can cancel before anything binds",
    ],
    // Twin-to-twin talks never bind without the human. Ever.
    status: input.held ? "held" : input.humanApproved ? "approved" : "needs_approval",
    receiptId: receiptId(`twin:${topic}`),
    note: "HOPE-to-HOPE negotiation is draft-only until Skyler approves exact terms.",
  };
}

/* ---------------- Ambient mode ---------------- */
export function ambientMode(input: { hour?: number; reducedMotion?: boolean } = {}) {
  const hour = Math.min(23, Math.max(0, input.hour ?? 20));
  const phase = hour < 6 ? "night" : hour < 11 ? "morning" : hour < 17 ? "day" : hour < 21 ? "golden hour" : "evening";
  return {
    trustLabel: "simulation" as const,
    phase,
    scene: `Living Fayetteville at ${phase}: Square lights, Greenway breeze, agents quietly tending their areas.`,
    sound: "optional soft ambience, off by default",
    motion: input.reducedMotion ? "still (reduced motion respected)" : "slow breathing, never flashing",
    glanceables: ["karma today", "next quest", "approvals waiting", "charity co-op progress"],
  };
}

/* ---------------- Cross-area combos ---------------- */
export interface Combo { id: string; name: string; areas: string[]; steps: string[]; karma: number; receiptId: string }
export function crossAreaCombos(daySeed = 1): Combo[] {
  const all: Array<Omit<Combo, "receiptId">> = [
    { id: "learn-play-give", name: "Learn → Play → Give", areas: ["SkySchool", "SkyGaming", "Charity"], steps: ["Finish a lesson", "Win a chess puzzle", "Match-give part of the karma"], karma: 40 },
    { id: "create-share-earn", name: "Create → Share → Earn", areas: ["Creator Studio", "SkyCommunity", "Shop"], steps: ["Publish a Dream Studio piece", "Share it in community", "List it in the shop (utility credits)"], karma: 50 },
    { id: "local-legend", name: "Local Legend", areas: ["Events & Local", "SkyCommunity", "Charity"], steps: ["Check in on the living map", "Spotlight a local business", "Join the co-op charity goal"], karma: 45 },
    { id: "live-learn-connect", name: "Live → Learn → Connect", areas: ["SkyLive", "SkySchool", "SkyChat"], steps: ["Attend a live class", "Pass the quiz", "Say hello in the class chat"], karma: 40 },
    { id: "agent-teamwork", name: "Agent Teamwork", areas: ["Agents", "HOPE", "Shop"], steps: ["Approve one agent receipt", "Ask HOPE for next move", "Complete a shop quest"], karma: 35 },
  ];
  const rotated = [...all.slice(daySeed % all.length), ...all.slice(0, daySeed % all.length)];
  return rotated.slice(0, 3).map((c) => ({ ...c, receiptId: receiptId(`combo:${c.id}:${daySeed}`) }));
}

/* ---------------- Micro-delights ---------------- */
export function microDelights(daySeed = 1): string[] {
  const pool = [
    "HOPE remembered your chess club night and left a puzzle on your doorstep.",
    "A newcomer you welcomed just earned their first badge. You were part of that.",
    "The Fayetteville map twinkles where a local business got its first spotlight.",
    "Your companion Sage saved your teach-back as a flashcard (with consent).",
    "Charity co-op bar nudged forward while you slept — receipts in the ledger.",
    "Knightly the chess buddy blundered on purpose and winked. Rematch?",
    "Golden-hour ambient mode: Dickson Street lights, zero notifications, just breathing room.",
    "A creator remixed your Dream Studio piece and credited you in the lineage.",
  ];
  return [0, 1, 2].map((i) => pool[(daySeed + i * 3) % pool.length]);
}

/* ---------------- Creator flywheel ---------------- */
export function creatorFlywheel(input: { piecesPublished?: number; remixes?: number; utilityCreditsEarned?: number } = {}) {
  const pieces = Math.max(0, input.piecesPublished ?? 3);
  const remixes = Math.max(0, input.remixes ?? 5);
  const earned = Math.max(0, input.utilityCreditsEarned ?? 120);
  return {
    trustLabel: "simulation" as const,
    loop: ["Create in Dream Studio", "Publish to shop shelves", "Community remixes with lineage credit", "Utility credits circulate (70/20/10 creator/treasury/charity)", "HOPE surfaces rising creators honestly"],
    stats: { piecesPublished: pieces, remixes, utilityCreditsEarned: earned, split: { creator: Math.round(earned * 0.7), treasury: Math.round(earned * 0.2), charity: earned - Math.round(earned * 0.7) - Math.round(earned * 0.2) } },
    honesty: "No fake engagement, no bought placement, no promised income. Discovery by real use.",
    receiptId: receiptId(`flywheel:${pieces}:${remixes}:${earned}`),
  };
}

/* ---------------- Local quests (Fayetteville) ---------------- */
export function localQuests(daySeed = 1) {
  const pool = [
    { id: "square-hello", place: "Fayetteville Square", quest: "Spotlight a Square business and say hello in community", karma: 15, minutes: 5 },
    { id: "dickson-walk", place: "Dickson Street", quest: "Check in (simulation) and share a neighbor tip, not an ad", karma: 10, minutes: 3 },
    { id: "greenway-breathe", place: "Razorback Greenway", quest: "Trail moment + health habit log, grace-day friendly", karma: 10, minutes: 10 },
    { id: "university-learn", place: "University area", quest: "Join a language-exchange room or SkySchool study circle", karma: 15, minutes: 15 },
    { id: "lake-calm", place: "Lake Fayetteville", quest: "Ambient-mode sunset check-in, notifications off", karma: 5, minutes: 5 },
    { id: "sequoyah-view", place: "Mount Sequoyah", quest: "Photo-free gratitude post: one good thing about NWA", karma: 10, minutes: 3 },
  ];
  const rotated = [...pool.slice(daySeed % pool.length), ...pool.slice(0, daySeed % pool.length)];
  return rotated.slice(0, 3).map((q) => ({ ...q, receiptId: receiptId(`local:${q.id}:${daySeed}`), trustLabel: "simulation" as const }));
}

/* ---------------- Charity matching (capped, transparent) ---------------- */
export function charityMatching(input: { giveCredits?: number; matchCapCredits?: number; poolRemaining?: number } = {}) {
  const give = Math.max(0, Math.floor(input.giveCredits ?? 50));
  const cap = Math.max(0, Math.floor(input.matchCapCredits ?? 100));
  const pool = Math.max(0, Math.floor(input.poolRemaining ?? 1000));
  const match = Math.min(give, cap, pool);
  return {
    trustLabel: "simulation" as const,
    giveCredits: give,
    matchCredits: match,
    totalToCharity: give + match,
    matchCapCredits: cap,
    poolRemainingAfter: pool - match,
    capped: match < give,
    ledger: "Public ledger entry with receipt; simulated credits only, no real-money claim.",
    receiptId: receiptId(`charity:${give}:${match}:${pool}`),
  };
}

/* ---------------- Chess coach ---------------- */
export function chessCoach(input: { rating?: number; lastResult?: "win" | "loss" | "draw"; daySeed?: number } = {}) {
  const rating = Math.min(3000, Math.max(100, input.rating ?? 1200));
  const seed = input.daySeed ?? 1;
  const themes = ["quiet moves over loud ones", "king safety before pawn grabs", "endgame patience", "develop before you attack", "check every check, capture, threat"];
  return {
    agent: "Knightly, chess coach (AI agent)",
    trustLabel: "simulation" as const,
    rating,
    puzzle: { theme: themes[seed % themes.length], difficulty: rating < 1000 ? "gentle" : rating < 1600 ? "club" : "sharp", karma: 10 },
    feedback: input.lastResult === "loss"
      ? "Tough one. One blunder doesn't define the game — let's find the turning point together, kindly."
      : input.lastResult === "win"
        ? "Strong game. Notice what worked: patience, then precision. Bank that pattern."
        : "Solid. Draws teach defense — today we sharpen converting small edges.",
    clubInvite: "Fayetteville chess club night: casual boards, all levels, kid-safe tables.",
    receiptId: receiptId(`chess:${rating}:${seed}`),
  };
}

/* ---------------- Bundle + audit ---------------- */
export function livingUpgradesBundle(input: { daySeed?: number; hour?: number; memoryConsent?: boolean; rating?: number } = {}) {
  const daySeed = input.daySeed ?? 1;
  return {
    trustLabel: "simulation" as const,
    companions: companions({ memoryConsent: input.memoryConsent }),
    digitalTwin: digitalTwinNegotiation({}),
    ambient: ambientMode({ hour: input.hour }),
    combos: crossAreaCombos(daySeed),
    microDelights: microDelights(daySeed),
    creatorFlywheel: creatorFlywheel({}),
    localQuests: localQuests(daySeed),
    charityMatching: charityMatching({}),
    chessCoach: chessCoach({ rating: input.rating, daySeed }),
    guardrails: LIVING_UPGRADES_GUARDRAILS,
  };
}

export function livingUpgradesAudit(): string[] {
  const errors: string[] = [];
  const noConsent = companions({ memoryConsent: false, taught: ["likes chess"] });
  if (!noConsent.every((c) => c.memories.length === 0)) errors.push("memory must stay empty without consent");
  if (teachCompanion(noConsent[0], "my password is x").ok) errors.push("secrets must never be stored");
  const twin = digitalTwinNegotiation({});
  if (twin.status !== "needs_approval") errors.push("twin negotiation must be approval-gated by default");
  if (digitalTwinNegotiation({ humanApproved: true }).status !== "approved") errors.push("approved twin terms should pass");
  const match = charityMatching({ giveCredits: 500, matchCapCredits: 100, poolRemaining: 1000 });
  if (match.matchCredits !== 100 || !match.capped) errors.push("charity matching must respect cap");
  const fly = creatorFlywheel({ utilityCreditsEarned: 100 });
  const s = fly.stats.split;
  if (s.creator + s.treasury + s.charity !== 100) errors.push("flywheel split must sum to earned");
  if (crossAreaCombos(2).length !== 3) errors.push("combos must offer 3");
  if (localQuests(2).length !== 3) errors.push("local quests must offer 3");
  if (microDelights(1).join() === microDelights(2).join()) errors.push("micro-delights must rotate");
  if (!chessCoach({}).agent.includes("(AI agent)")) errors.push("chess coach must be disclosed");
  if (!ambientMode({ reducedMotion: true }).motion.includes("reduced")) errors.push("ambient must respect reduced motion");
  return errors;
}
