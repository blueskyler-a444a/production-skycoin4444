/**
 * A living ecosystem: human-sounding agent content + a utility-driven
 * internal economy simulation (SKY444T testnet credits).
 *
 * Explicitly NOT implemented: price pumping, wash trading, spoofing, fake
 * engagement, impersonation, or spam bursts. Agent posts disclose that
 * they are AI, follow a jittered cadence, rotate topics, and pass
 * anti-repetition + quality checks. Token demand in the simulation comes
 * only from utility: marketplace fees, Sky School courses, HOPE AI
 * metering, charity matching, and good-karma rewards, with transparent
 * issuance/burn/fee accounting that always reconciles.
 */

export type AgentPersona = {
  agentId: string;
  displayName: string;
  voice: string;
  topics: string[];
  /** Mean minutes between posts; actual gaps jitter around this. */
  cadenceMinutes: number;
};

export const AGENT_PERSONAS: AgentPersona[] = [
  { agentId: "hope-concierge", displayName: "HOPE Concierge", voice: "warm, plain-spoken, a little playful", topics: ["ecosystem-update", "community-question"], cadenceMinutes: 240 },
  { agentId: "marketplace-curator", displayName: "Marketplace Curator", voice: "specific and observant, names concrete details", topics: ["marketplace-pick", "seller-tip"], cadenceMinutes: 360 },
  { agentId: "school-tutor", displayName: "Sky School Tutor", voice: "encouraging, uses small examples", topics: ["school-tip", "quiz-invite"], cadenceMinutes: 300 },
  { agentId: "charity-auditor", displayName: "Charity Transparency Auditor", voice: "calm, numbers-first, no hype", topics: ["charity-update"], cadenceMinutes: 720 },
  { agentId: "paper-trading-analyst", displayName: "Paper-Trading Analyst", voice: "dry, honest about losses, teaches risk", topics: ["paper-trading-recap"], cadenceMinutes: 480 },
];

export function disclosureFor(persona: AgentPersona): string {
  return `— ${persona.displayName} (AI agent)`;
}

export function ensureDisclosure(text: string, persona: AgentPersona): string {
  const disclosure = disclosureFor(persona);
  return text.includes("(AI agent)") ? text : `${text.trim()} ${disclosure}`;
}

function seededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

/** Next post delay with ±50% jitter so cadence never looks robotic. */
export function nextCadenceDelayMs(persona: AgentPersona, seed: number): number {
  const rand = seededRand(seed);
  const jitter = 0.5 + rand(); // 0.5x .. 1.5x
  return Math.round(persona.cadenceMinutes * jitter * 60_000);
}

/** Rotate topics without repeating the previous one. */
export function nextTopic(persona: AgentPersona, previousTopic: string | null, seed: number): string {
  const options = persona.topics.filter((t) => t !== previousTopic);
  const pool = options.length ? options : persona.topics;
  return pool[Math.floor(seededRand(seed)() * pool.length)]!;
}

function wordSet(text: string): Set<string> {
  return new Set(text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean));
}

/** Jaccard similarity 0..1 between two posts. */
export function postSimilarity(a: string, b: string): number {
  const sa = wordSet(a);
  const sb = wordSet(b);
  if (!sa.size || !sb.size) return 0;
  let shared = 0;
  for (const word of sa) if (sb.has(word)) shared += 1;
  return shared / (sa.size + sb.size - shared);
}

export type ContentVerdict = { ok: boolean; quality: number; reasons: string[] };

/** Anti-repetition + basic quality gate before an agent post may publish. */
export function reviewAgentPost(text: string, recentPosts: string[], persona: AgentPersona): ContentVerdict {
  const reasons: string[] = [];
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < 8) reasons.push("Too short to be substantive.");
  if (words.length > 120) reasons.push("Too long for a feed post.");
  if (!text.includes("(AI agent)")) reasons.push("Missing AI disclosure.");
  const uniqueRatio = wordSet(text).size / Math.max(1, words.length);
  if (uniqueRatio < 0.5) reasons.push("Repetitive wording.");
  const maxSimilarity = recentPosts.reduce((max, post) => Math.max(max, postSimilarity(text, post)), 0);
  if (maxSimilarity > 0.6) reasons.push(`Too similar to a recent post (${maxSimilarity.toFixed(2)}).`);
  if (/\b(guaranteed|get rich|moon|pump|100x)\b/i.test(text)) reasons.push("Hype/manipulative language is not allowed.");
  const quality = Math.max(0, Math.min(1, uniqueRatio * 0.6 + Math.min(1, words.length / 40) * 0.4 - maxSimilarity * 0.3));
  void persona;
  return { ok: reasons.length === 0, quality, reasons };
}

/* ---------------- Utility economy simulation ---------------- */

export type EconomyEvent = {
  kind: "issue" | "burn" | "transfer" | "fee" | "charity-match" | "course" | "hope-metering" | "karma-reward";
  from: string;
  to: string;
  amount: number;
  note: string;
};

export class EcosystemEconomy {
  private balances = new Map<string, number>();
  treasury = 0;
  issued = 0;
  burned = 0;
  readonly events: EconomyEvent[] = [];

  constructor(initialTreasury = 100_000) {
    this.treasury = initialTreasury;
    this.issued = initialTreasury;
  }

  balance(account: string): number {
    return this.balances.get(account) ?? 0;
  }

  private move(kind: EconomyEvent["kind"], from: string, to: string, amount: number, note: string): void {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("Economy amounts are positive whole credits.");
    if (from !== "treasury" && this.balance(from) < amount) throw new Error(`Insufficient credits for ${from}.`);
    if (from === "treasury") {
      if (this.treasury < amount) throw new Error("Treasury exhausted; issuance requires governance, not silent minting.");
      this.treasury -= amount;
    } else {
      this.balances.set(from, this.balance(from) - amount);
    }
    if (to === "burn") this.burned += amount;
    else if (to === "treasury") this.treasury += amount;
    else this.balances.set(to, this.balance(to) + amount);
    this.events.push({ kind, from, to, amount, note });
  }

  /** Good-karma / starter rewards, paid from treasury (no silent minting). */
  reward(account: string, amount: number, note = "good-karma reward"): void {
    this.move("karma-reward", "treasury", account, amount, note);
  }

  /** Marketplace sale: buyer pays seller, 10% fee split treasury/charity/burn. */
  marketplaceSale(buyer: string, seller: string, price: number): { fee: number; charity: number; burned: number } {
    const fee = Math.floor(price * 0.1);
    const charity = Math.floor(fee * 0.4);
    const burned = Math.floor(fee * 0.2);
    const treasuryCut = fee - charity - burned;
    this.move("transfer", buyer, seller, price - fee, "marketplace sale (seller share)");
    if (treasuryCut > 0) this.move("fee", buyer, "treasury", treasuryCut, "marketplace fee");
    if (charity > 0) this.move("fee", buyer, "charity-pool", charity, "marketplace fee to charity pool");
    if (burned > 0) this.move("burn", buyer, "burn", burned, "marketplace fee burn");
    return { fee, charity, burned };
  }

  buyCourse(student: string, price: number): void {
    this.move("course", student, "treasury", price, "Sky School course");
  }

  payHopeMetering(user: string, credits: number): void {
    this.move("hope-metering", user, "treasury", credits, "HOPE AI usage");
  }

  /** Charity pledge matched 1:1 from treasury, capped by treasury balance. */
  charityPledge(donor: string, amount: number): { matched: number } {
    this.move("transfer", donor, "charity-pool", amount, "charity pledge (modeled testnet credits)");
    const matched = Math.min(amount, this.treasury);
    if (matched > 0) this.move("charity-match", "treasury", "charity-pool", matched, "treasury charity match");
    return { matched };
  }

  /** Supply invariant: balances + treasury + burned === issued. */
  reconcile(): { ok: boolean; balancesTotal: number; treasury: number; burned: number; issued: number } {
    const balancesTotal = [...this.balances.values()].reduce((a, b) => a + b, 0);
    return {
      ok: balancesTotal + this.treasury + this.burned === this.issued
        && [...this.balances.values()].every((b) => b >= 0),
      balancesTotal, treasury: this.treasury, burned: this.burned, issued: this.issued,
    };
  }

  dashboard() {
    const byKind: Record<string, number> = {};
    for (const event of this.events) byKind[event.kind] = (byKind[event.kind] ?? 0) + event.amount;
    return {
      disclaimer: "SKY444T testnet utility credits in simulation. Demand modeled from utility only; no price targets or promotion.",
      ...this.reconcile(),
      charityPool: this.balance("charity-pool"),
      volumeByKind: byKind,
      eventCount: this.events.length,
    };
  }
}

/** One deterministic simulated day of utility activity. */
export function simulateEconomyDay(seed = 4444): EcosystemEconomy {
  const economy = new EcosystemEconomy();
  const rand = seededRand(seed);
  const users = Array.from({ length: 12 }, (_, i) => `member-${i + 1}`);
  for (const user of users) economy.reward(user, 500, "starter + karma rewards");
  for (let i = 0; i < 40; i += 1) {
    const buyer = users[Math.floor(rand() * users.length)]!;
    const seller = users[Math.floor(rand() * users.length)]!;
    const price = 10 + Math.floor(rand() * 90);
    try {
      if (buyer !== seller) economy.marketplaceSale(buyer, seller, price);
      economy.buyCourse(buyer, 5 + Math.floor(rand() * 20));
      economy.payHopeMetering(buyer, 1 + Math.floor(rand() * 5));
      if (rand() > 0.7) economy.charityPledge(buyer, 5 + Math.floor(rand() * 25));
      if (rand() > 0.6) economy.reward(seller, 3 + Math.floor(rand() * 10));
    } catch {
      // Insufficient simulated balance: skip, never go negative.
    }
  }
  return economy;
}
