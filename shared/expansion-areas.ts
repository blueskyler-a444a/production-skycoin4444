/**
 * Skycoin4444 expansion areas (approved after the core 17):
 *
 * A. Live Messaging — forward-secret private chat (symmetric ratchet
 *    demo), group rooms per area, agent channels, reactions/threads,
 *    HOPE summarize/translate/draft (always labeled), personhood badges.
 * B. Social upgraded — live rooms, local circles, creator profiles with
 *    shop shelves, social-commerce attachments, challenges/co-op quests.
 * C. Investors Area — Project Value & Rarity Monitor. Transparent real
 *    metrics ONLY: no invented valuation, promised returns, or price
 *    hype anywhere in this module's outputs.
 * D. Missing areas — Creator Studio, Events & Local, Jobs & Gigs,
 *    Health & Habits, Family & Kids, Games Arcade, Media & Music,
 *    Local Services, Developer Platform, Help & Human Support.
 *
 * Simulated/testnet credits only. No real payments, custody, minting,
 * transfers, mainnet, live trading, gambling, or dark patterns.
 * Child-safety defaults are strict: no public kid profiles, parent
 * controls gate everything, allowances are capped.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { contentId, TransparencyLog } from "./frontier";
import { reputationBand } from "./super-app";

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const round2 = (n: number) => Math.round(n * 100) / 100;
const sha256 = (s: string) => createHash("sha256").update(s).digest();

/* ================= A. Live Messaging ================= */

/**
 * Forward-secret session (symmetric-key ratchet, AES-256-GCM).
 * Each message uses a fresh key derived from the chain; the chain
 * advances one-way, so compromising today's state cannot decrypt
 * yesterday's messages. This is the symmetric half of a Signal-style
 * ratchet; the DH half + prekey bundles are roadmap (FRONTIER_ROADMAP).
 * Keys live only in memory here; nothing is persisted or transmitted.
 */
export class ForwardSecretSession {
  private chainKey: Buffer;
  private counter = 0;
  constructor(sharedSecret: string) {
    if (!sharedSecret || sharedSecret.length < 16) throw new Error("Shared secret must be at least 16 characters.");
    this.chainKey = sha256(`sky444-fs-root:${sharedSecret}`);
  }
  private nextMessageKey(): Buffer {
    const messageKey = createHash("sha256").update(Buffer.concat([this.chainKey, Buffer.from(":msg")])).digest();
    this.chainKey = createHash("sha256").update(Buffer.concat([this.chainKey, Buffer.from(":chain")])).digest();
    return messageKey;
  }
  encrypt(plaintext: string): { counter: number; iv: string; ciphertext: string; tag: string } {
    const key = this.nextMessageKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    return { counter: this.counter++, iv: iv.toString("base64"), ciphertext: ciphertext.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
  }
  /** Receiver must ratchet in order; out-of-order delivery needs skipped-key storage (roadmap). */
  decrypt(envelope: { counter: number; iv: string; ciphertext: string; tag: string }): string {
    if (envelope.counter !== this.counter) throw new Error(`Out-of-order message: expected ${this.counter}, got ${envelope.counter}.`);
    const key = this.nextMessageKey();
    this.counter += 1;
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
    decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]).toString("utf8");
  }
  get messagesRatcheted(): number {
    return this.counter;
  }
}

export type ChatRoom = { id: string; area: string; kind: "area" | "agent-channel" | "local" | "dm"; members: string[]; agentMembers: string[] };

export function roomDirectory(areas: string[]): ChatRoom[] {
  return areas.map((area) => ({
    id: `room:${area}`,
    area,
    kind: "area" as const,
    members: [],
    agentMembers: [],
  }));
}

export type ChatMessage = {
  id: string;
  roomId: string;
  author: string;
  authorIsAgent: boolean;
  personhoodVerified: boolean;
  text: string;
  threadParentId?: string;
  reactions: Record<string, string[]>; // emoji -> userIds
  at: number;
};

export function postChatMessage(input: Omit<ChatMessage, "id" | "reactions">): ChatMessage & { authorLabel: string; badge: string | null } {
  return {
    ...input,
    id: contentId(`${input.roomId}|${input.author}|${input.at}|${input.text}`),
    reactions: {},
    authorLabel: input.authorIsAgent ? `${input.author} (AI agent)` : input.author,
    badge: input.personhoodVerified ? "personhood-verified" : null,
  };
}

export function toggleReaction(message: ChatMessage, emoji: string, userId: string): ChatMessage {
  const current = new Set(message.reactions[emoji] ?? []);
  if (current.has(userId)) current.delete(userId);
  else current.add(userId);
  return { ...message, reactions: { ...message.reactions, [emoji]: [...current] } };
}

export function threadView(messages: ChatMessage[], parentId: string): ChatMessage[] {
  return messages.filter((m) => m.id === parentId || m.threadParentId === parentId).sort((a, b) => a.at - b.at);
}

/** HOPE chat assists are always labeled and never sent without the human. */
export function hopeChatAssist(kind: "summarize" | "translate" | "draft", text: string, targetLanguage?: string) {
  const preview = text.length > 240 ? `${text.slice(0, 240)}…` : text;
  return {
    kind,
    label: "HOPE AI assist — review before sending",
    requiresHumanSend: true,
    output:
      kind === "summarize"
        ? `Summary (simulated): ${preview}`
        : kind === "translate"
          ? `[${targetLanguage ?? "es"} translation placeholder — wire an LLM provider to enable] ${preview}`
          : `Draft reply (simulated): Thanks for sharing — ${preview}`,
  };
}

/* ================= B. Social upgraded ================= */

export type CreatorProfile = {
  userId: string;
  displayName: string;
  personhoodVerified: boolean;
  reputation01: number;
  shelfSkus: string[];
  followers: number;
};

export function creatorProfileView(p: CreatorProfile) {
  return {
    ...p,
    badge: p.personhoodVerified ? "personhood-verified" : null,
    reputation: reputationBand(p.reputation01),
    shelfNote: "Creator shelf: one cart, escrow checkout, karma on every card.",
  };
}

export type SocialAttachment =
  | { kind: "product" | "course" | "charity" | "agent-service"; sku: string; title: string; priceCredits: number };

/** Social commerce: attachments carry price + escrow note, never pressure timers. */
export function socialPostWithAttachment(input: { author: string; text: string; attachment?: SocialAttachment }) {
  return {
    author: input.author,
    text: input.text,
    attachment: input.attachment
      ? { ...input.attachment, checkout: "one-cart escrow checkout (simulated credits)", pressureTactics: "none — no countdowns, no fake scarcity" }
      : null,
  };
}

export function localCircle(input: { city: string; members: Array<{ userId: string; distanceKm: number; personhoodVerified: boolean }>; radiusKm?: number }) {
  const radius = input.radiusKm ?? 25;
  const nearby = input.members.filter((m) => m.distanceKm <= radius).sort((a, b) => a.distanceKm - b.distanceKm);
  return {
    city: input.city,
    radiusKm: radius,
    members: nearby,
    verifiedShare: nearby.length === 0 ? 0 : round2(nearby.filter((m) => m.personhoodVerified).length / nearby.length),
    note: "Exact locations are never shared; distance bands only.",
  };
}

export function liveRoom(input: { roomId: string; present: number; capacity: number; agentHosts: string[] }) {
  const capacity = Math.max(1, input.capacity);
  return {
    roomId: input.roomId,
    present: Math.max(0, input.present),
    capacity,
    fullnessPct: Math.round(clamp01(input.present / capacity) * 100),
    joinable: input.present < capacity,
    agentHosts: input.agentHosts.map((a) => `${a} (AI agent)`),
  };
}

/* ================= C. Investors: Value & Rarity Monitor ================= */

export const INVESTOR_DISCLAIMER =
  "Transparency monitor only. These are operational metrics and collectible supply facts. " +
  "Nothing here is a valuation, a price, a promise of returns, or investment advice. " +
  "SKY444T activity shown is testnet/simulated unless explicitly labeled otherwise.";

export type ProjectMetrics = {
  activeUsers: number;
  utilityCirculationCredits: number;
  testnetVolume: number;
  coursesCompleted: number;
  charityCreditsModeled: number;
  agentTasksCompleted: number;
  treasuryCredits: number;
  supplyMinted: number;
  supplyCirculating: number;
  supplyBurned: number;
  asOf: string;
};

/** Real metrics only, supply reconciled, zero hype fields by construction. */
export function projectValueMonitor(m: ProjectMetrics) {
  const reconciles = Math.abs(m.supplyCirculating + m.treasuryCredits + m.supplyBurned - m.supplyMinted) < 0.01;
  return {
    disclaimer: INVESTOR_DISCLAIMER,
    asOf: m.asOf,
    metrics: {
      activeUsers: Math.max(0, m.activeUsers),
      utilityCirculationCredits: Math.max(0, m.utilityCirculationCredits),
      testnetVolume: Math.max(0, m.testnetVolume),
      coursesCompleted: Math.max(0, m.coursesCompleted),
      charityCreditsModeled: Math.max(0, m.charityCreditsModeled),
      agentTasksCompleted: Math.max(0, m.agentTasksCompleted),
      treasuryCredits: Math.max(0, m.treasuryCredits),
    },
    supply: {
      minted: m.supplyMinted,
      circulating: m.supplyCirculating,
      burned: m.supplyBurned,
      treasury: m.treasuryCredits,
      reconciles,
      burnSharePct: m.supplyMinted > 0 ? round2((m.supplyBurned / m.supplyMinted) * 100) : 0,
    },
  };
}

export type Collectible = {
  id: string;
  name: string;
  totalSupply: number;
  claimed: number;
  traits: Record<string, string>;
  owners: Record<string, number>; // ownerId -> count
};

/** Rarity from transparent supply + trait frequency; concentration = anti-whale lens. */
export function rarityMonitor(items: Collectible[]) {
  const traitCounts = new Map<string, number>();
  for (const item of items) {
    for (const [k, v] of Object.entries(item.traits)) {
      const key = `${k}=${v}`;
      traitCounts.set(key, (traitCounts.get(key) ?? 0) + 1);
    }
  }
  return items.map((item) => {
    const ownerCounts = Object.values(item.owners).sort((a, b) => b - a);
    const held = ownerCounts.reduce((a, b) => a + b, 0);
    const topOwnerShare = held > 0 ? round2((ownerCounts[0] ?? 0) / held) : 0;
    const traitRarity = Object.entries(item.traits).map(([k, v]) => ({
      trait: `${k}=${v}`,
      frequencyPct: items.length ? round2(((traitCounts.get(`${k}=${v}`) ?? 0) / items.length) * 100) : 0,
    }));
    return {
      id: item.id,
      name: item.name,
      totalSupply: item.totalSupply,
      claimed: Math.min(item.claimed, item.totalSupply),
      unclaimed: Math.max(0, item.totalSupply - item.claimed),
      claimedPct: item.totalSupply > 0 ? round2((Math.min(item.claimed, item.totalSupply) / item.totalSupply) * 100) : 0,
      uniqueOwners: ownerCounts.length,
      topOwnerShare,
      concentrationFlag: topOwnerShare > 0.25 ? "concentrated — one owner holds over 25%" : "distributed",
      traitRarity,
      note: "Supply and ownership facts only; no price or return implication.",
    };
  });
}

export type Milestone = { id: string; title: string; status: "shipped" | "in-progress" | "planned"; evidence?: string };

export function milestoneTracker(milestones: Milestone[]) {
  const shipped = milestones.filter((m) => m.status === "shipped");
  return {
    total: milestones.length,
    shipped: shipped.length,
    inProgress: milestones.filter((m) => m.status === "in-progress").length,
    planned: milestones.filter((m) => m.status === "planned").length,
    shippedPct: milestones.length ? Math.round((shipped.length / milestones.length) * 100) : 0,
    shippedWithoutEvidence: shipped.filter((m) => !m.evidence).map((m) => m.id),
    note: "Shipped means merged code with evidence (PR/tests/audit), not announcements.",
  };
}

/** Governance + treasury transparency on the hash-linked ledger. */
export class TreasuryTransparency {
  private log = new TransparencyLog();
  record(kind: "treasury-in" | "treasury-out" | "governance-vote" | "proposal", detail: string): string {
    return this.log.append(`${kind}:${detail}`);
  }
  verify(): boolean {
    return this.log.verify();
  }
  entries() {
    return this.log.entries;
  }
}

/* ================= D. Missing areas ================= */

/* Creator Studio */
export function creatorStudio(input: {
  posts: number;
  streams: number;
  salesCredits: number;
  students: number;
  scheduled: number;
}) {
  return {
    dashboard: { ...input },
    agentAssist: ["editing suggestions (labeled, human approves)", "scheduling within quiet hours", "caption drafts"],
    analyticsNote: "Aggregate analytics only, k-anonymity suppressed below cohort threshold.",
    revenueNote: "Simulated credits; no payout rails wired.",
  };
}

/* Events & Local */
export type LocalEvent = { id: string; title: string; city: string; kind: "meetup" | "chess" | "networking" | "charity"; capacity: number; ticketCredits: number; karmaReward: number };

export function eventBooking(event: LocalEvent, input: { booked: number; personhoodVerified: boolean; balanceCredits: number }) {
  const seatsLeft = Math.max(0, event.capacity - input.booked);
  const canBook = seatsLeft > 0 && input.balanceCredits >= event.ticketCredits;
  return {
    eventId: event.id,
    seatsLeft,
    canBook,
    checkIn: input.personhoodVerified ? "personhood check-in ready" : "verify personhood at the door",
    karmaOnAttend: event.karmaReward,
    note: "Tickets in simulated credits; refunds return to balance if the event cancels.",
  };
}

/* Jobs & Gigs */
export type Gig = { id: string; title: string; budgetCredits: number; requiredSkills: string[]; humanOrAgent: "human" | "agent" | "either" };

export function gigMatch(gig: Gig, candidate: { skills: string[]; reputation01: number; isAgent: boolean }) {
  const kindOk = gig.humanOrAgent === "either" || (gig.humanOrAgent === "agent") === candidate.isAgent;
  const matched = gig.requiredSkills.filter((s) => candidate.skills.includes(s));
  const skillPct = gig.requiredSkills.length === 0 ? 1 : matched.length / gig.requiredSkills.length;
  return {
    gigId: gig.id,
    eligible: kindOk && skillPct >= 0.5,
    skillPct: round2(skillPct),
    missingSkills: gig.requiredSkills.filter((s) => !candidate.skills.includes(s)),
    reputation: reputationBand(candidate.reputation01),
    escrow: "budget held in escrow until delivery is accepted (simulated credits)",
    credentialNote: "Sky School certificates count as skill credentials.",
  };
}

/* Health & Habits — private by default */
export function habitStreakProof(input: { userId: string; habit: string; streakDays: number; salt: string }) {
  // Commitment-style proof: reveals "streak >= N" band, not the raw log.
  const band = input.streakDays >= 30 ? "30+" : input.streakDays >= 14 ? "14+" : input.streakDays >= 7 ? "7+" : input.streakDays >= 1 ? "1+" : "0";
  return {
    habit: input.habit,
    streakBand: band,
    proofId: contentId(`${input.userId}|${input.habit}|${band}|${input.salt}`),
    privacy: "Private by default. Only the band is provable; raw health data never leaves the device layer.",
  };
}

export function habitChallenge(input: { participants: number; completedToday: number; goalDays: number; day: number }) {
  return {
    ...input,
    completionPct: input.participants > 0 ? Math.round(clamp01(input.completedToday / input.participants) * 100) : 0,
    progressPct: Math.round(clamp01(input.day / Math.max(1, input.goalDays)) * 100),
    note: "Grace days apply; missing a day never shames or resets anyone publicly.",
  };
}

/* Family & Kids — strong child-safety defaults */
export type FamilyControls = {
  parentId: string;
  kidIds: string[];
  allowanceCapCredits: number;
  allowedAreas: string[];
  publicProfile: false; // kids never get public profiles — type-level guarantee
  messaging: "family-only";
};

export function familyControls(parentId: string, kidIds: string[], allowanceCapCredits = 50): FamilyControls {
  return {
    parentId,
    kidIds,
    allowanceCapCredits: Math.max(0, Math.min(200, allowanceCapCredits)),
    allowedAreas: ["sky-school", "daily-play", "games-arcade", "charity"],
    publicProfile: false,
    messaging: "family-only",
  };
}

export function kidQuestGuard(controls: FamilyControls, input: { kidId: string; area: string; spendCredits: number; spentThisWeek: number }) {
  const inFamily = controls.kidIds.includes(input.kidId);
  const areaOk = controls.allowedAreas.includes(input.area);
  const spendOk = input.spentThisWeek + input.spendCredits <= controls.allowanceCapCredits;
  return {
    allowed: inFamily && areaOk && spendOk,
    reasons: [
      ...(!inFamily ? ["not a family member"] : []),
      ...(!areaOk ? [`area ${input.area} is not parent-approved`] : []),
      ...(!spendOk ? ["weekly allowance cap reached"] : []),
    ],
    familyKarmaNote: "Kid quest karma pools to the family; parents see everything, strangers see nothing.",
  };
}

/* Games Arcade — no gambling */
export function tournament(input: { game: "chess" | "strategy" | "prediction"; entrants: number; rounds: number }) {
  return {
    ...input,
    format: input.entrants > 8 ? "swiss" : "round-robin",
    entryCredits: 0,
    prizes: "karma and badges only",
    gambling: "none — no stakes, no cash-out, no chance-based prizes",
  };
}

export function arcadeRating(input: { rating: number; opponentRating: number; result: "win" | "loss" | "draw"; kFactor?: number }) {
  const expected = 1 / (1 + 10 ** ((input.opponentRating - input.rating) / 400));
  const actual = input.result === "win" ? 1 : input.result === "draw" ? 0.5 : 0;
  return { newRating: Math.round(input.rating + (input.kFactor ?? 24) * (actual - expected)), expected: round2(expected) };
}

/* Media & Music */
export function mediaTip(input: { amountCredits: number; creatorId: string; tipperBalance: number; dailyTipCap?: number; tippedToday?: number }) {
  const cap = input.dailyTipCap ?? 100;
  const room = Math.max(0, cap - (input.tippedToday ?? 0));
  const amount = Math.max(0, Math.min(input.amountCredits, input.tipperBalance, room));
  return {
    creatorId: input.creatorId,
    tipCredits: round2(amount),
    capped: amount < input.amountCredits,
    note: "Tips in simulated credits with daily caps; collectibles are cosmetic.",
  };
}

/* Local Services */
export function localServiceBooking(input: {
  service: string;
  providerReputation01: number;
  priceCredits: number;
  requestedSlot: string;
}) {
  return {
    ...input,
    reputation: reputationBand(input.providerReputation01),
    escrow: "payment held in escrow until the job is marked done (simulated credits)",
    scheduling: "agent scheduling proposes slots; human confirms",
    serviceArea: "Northwest Arkansas (Fayetteville / Bentonville / Rogers)",
  };
}

/* Developer Platform */
export function developerApp(input: { appId: string; scopes: string[]; revenueSharePct?: number }) {
  const allowedScopes = ["read:profile", "read:catalog", "write:posts", "agents:invoke", "shop:checkout-simulated"];
  const granted = input.scopes.filter((s) => allowedScopes.includes(s));
  const denied = input.scopes.filter((s) => !allowedScopes.includes(s));
  return {
    appId: input.appId,
    grantedScopes: granted,
    deniedScopes: denied,
    revenueSharePct: Math.max(0, Math.min(90, input.revenueSharePct ?? 70)),
    note: "Revenue share in simulated credits. No real-money, custody, or mainnet scopes exist to grant.",
    sdk: "Agent SDK: scoped tools, audit log, kill switch — same policy engine as ecosystem agents.",
  };
}

/* Help & Human Support */
export type SupportTicket = { id: string; topic: string; openedAt: number; status: "hope" | "human" | "resolved"; severity: "low" | "high" };

export function supportRouting(ticket: SupportTicket, input: { hopeConfidence01: number; userAskedForHuman: boolean }) {
  const escalate = input.userAskedForHuman || ticket.severity === "high" || input.hopeConfidence01 < 0.6;
  return {
    ticketId: ticket.id,
    route: escalate ? "human" : "hope",
    transparency: "Ticket timeline is visible to the user end-to-end.",
    communityHelpers: "Vetted community helpers can assist on low-severity tickets, always labeled.",
    slaHours: ticket.severity === "high" ? 4 : 24,
  };
}
