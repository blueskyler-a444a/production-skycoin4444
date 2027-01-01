/**
 * External SKYCOIN4444 roadmap reconciliation.
 *
 * Maps the pasted external roadmap onto locked scope
 * (SCOPE_LOCK.md) without duplicating existing areas, and implements
 * the genuinely new domain logic: SkyChat typing/read receipts/
 * blocking, stories, language exchange, supplier dashboards +
 * commission accounting, SkyLive rooms, operator console, background
 * jobs, low-power mode.
 *
 * Status honesty rule: implemented != tested != deployed !=
 * operational. Nothing is "complete" because UI exists.
 * Simulated/testnet credits only; blockchain restricted until audited.
 */

export type DeliveryStatus = "planned" | "implemented" | "tested" | "deployed" | "operational";

export type RoadmapMapping = {
  externalItem: string;
  lockedArea: string;
  disposition: "already-covered" | "new" | "restricted";
  wave: 1 | 2 | 3 | "restricted";
  status: DeliveryStatus;
};

export const ROADMAP_RECONCILIATION: RoadmapMapping[] = [
  { externalItem: "Live messaging / SkyChat (presence, typing, receipts, media, blocking)", lockedArea: "18 Live Messaging", disposition: "already-covered", wave: 2, status: "tested" },
  { externalItem: "Voice/video calls", lockedArea: "18 Live Messaging", disposition: "new", wave: 3, status: "planned" },
  { externalItem: "E2E encryption where properly implemented", lockedArea: "18 Live Messaging / Identity", disposition: "already-covered", wave: 2, status: "tested" },
  { externalItem: "Social profiles/following/discovery", lockedArea: "10 Social / 19 Social upgraded", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Stories", lockedArea: "19 Social upgraded", disposition: "new", wave: 2, status: "tested" },
  { externalItem: "Live broadcasts / SkyLive (streaming, audience chat, virtual rooms, creator channels)", lockedArea: "21 Creator Studio + new SkyLive", disposition: "new", wave: 2, status: "tested" },
  { externalItem: "HOPE AI", lockedArea: "3 HOPE AI", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Education / Sky School", lockedArea: "12 Sky School", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Language exchange (matching, study groups, verified certificates)", lockedArea: "12 Sky School", disposition: "new", wave: 2, status: "tested" },
  { externalItem: "Marketplace clothing/tech, orders/refunds/fulfillment", lockedArea: "2 Shop / 11 Marketplace", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Supplier/admin dashboards, commission accounting", lockedArea: "11 Marketplace", disposition: "new", wave: 2, status: "tested" },
  { externalItem: "Gaming", lockedArea: "26 Games Arcade", disposition: "already-covered", wave: 3, status: "tested" },
  { externalItem: "Digital finance / blockchain", lockedArea: "5 Money / 14 Governance", disposition: "restricted", wave: "restricted", status: "planned" },
  { externalItem: "Charity", lockedArea: "13 Charity", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Identity email+PGP, recovery, sessions/devices, MFA", lockedArea: "4 Identity & ZK", disposition: "already-covered", wave: 1, status: "tested" },
  { externalItem: "Creator / publishing", lockedArea: "21 Creator Studio / 27 Media & Music", disposition: "already-covered", wave: 3, status: "tested" },
  { externalItem: "Notifications / discovery", lockedArea: "Technology: push + recommendations", disposition: "already-covered", wave: 2, status: "tested" },
  { externalItem: "Admin / Operator Console (users, moderation, analytics, feature switches, audit, health)", lockedArea: "16 Trust & Safety + 30 Help", disposition: "new", wave: 1, status: "tested" },
  { externalItem: "Infrastructure/mobile APIs, DB optimization", lockedArea: "Technology / PRODUCTION_PATH", disposition: "already-covered", wave: 1, status: "planned" },
  { externalItem: "Redis / background jobs", lockedArea: "Technology", disposition: "new", wave: 2, status: "tested" },
  { externalItem: "Low-power mode, performance, backup/DR", lockedArea: "Technology / PRODUCTION_PATH", disposition: "new", wave: 2, status: "tested" },
];

export function reconciliationSummary() {
  return {
    total: ROADMAP_RECONCILIATION.length,
    alreadyCovered: ROADMAP_RECONCILIATION.filter((r) => r.disposition === "already-covered").length,
    genuinelyNew: ROADMAP_RECONCILIATION.filter((r) => r.disposition === "new").map((r) => r.externalItem),
    restricted: ROADMAP_RECONCILIATION.filter((r) => r.disposition === "restricted").map((r) => r.externalItem),
    note: "Status = implemented/tested/deployed/operational. UI existing never counts as complete. Nothing here is deployed or operational yet.",
  };
}

/* ---------- SkyChat: typing, read receipts, blocking ---------- */

export class TypingIndicators {
  private typing = new Map<string, number>(); // room:user -> expiresAt
  set(roomId: string, userId: string, now: number, ttlMs = 4000): void {
    this.typing.set(`${roomId}:${userId}`, now + ttlMs);
  }
  whoIsTyping(roomId: string, now: number, excludeUserId?: string): string[] {
    const out: string[] = [];
    for (const [key, expiresAt] of this.typing) {
      const [room, user] = key.split(":");
      if (room === roomId && expiresAt > now && user !== excludeUserId) out.push(user!);
    }
    return out.sort();
  }
}

export type ReadReceipt = { messageId: string; userId: string; readAt: number };

export function readBy(receipts: ReadReceipt[], messageId: string): string[] {
  return [...new Set(receipts.filter((r) => r.messageId === messageId).map((r) => r.userId))].sort();
}

export class BlockList {
  private blocks = new Map<string, Set<string>>();
  block(userId: string, blockedId: string): void {
    if (userId === blockedId) throw new Error("Cannot block yourself.");
    const set = this.blocks.get(userId) ?? new Set<string>();
    set.add(blockedId);
    this.blocks.set(userId, set);
  }
  unblock(userId: string, blockedId: string): void {
    this.blocks.get(userId)?.delete(blockedId);
  }
  /** Blocked either direction = no DM, no mentions surfaced. */
  canInteract(a: string, b: string): boolean {
    return !(this.blocks.get(a)?.has(b) || this.blocks.get(b)?.has(a));
  }
  report(userId: string, reportedId: string, reason: string) {
    return { reporter: userId, reported: reportedId, reason, route: "trust-safety queue", slaHours: 24 };
  }
}

/* ---------- Stories ---------- */

export type Story = { id: string; author: string; createdAt: number; expiresAt: number; viewers: string[] };

export function createStory(author: string, now: number, ttlMs = 24 * 3600000): Story {
  return { id: `story:${author}:${now}`, author, createdAt: now, expiresAt: now + ttlMs, viewers: [] };
}

export function activeStories(stories: Story[], now: number): Story[] {
  return stories.filter((s) => s.expiresAt > now).sort((a, b) => b.createdAt - a.createdAt);
}

/* ---------- Language exchange ---------- */

export type LanguageLearner = { userId: string; native: string; learning: string; level: "beginner" | "intermediate" | "advanced"; personhoodVerified: boolean };

/** Reciprocal matching: A learns B's native and vice versa. Personhood required. */
export function languageExchangeMatches(learners: LanguageLearner[]) {
  const eligible = learners.filter((l) => l.personhoodVerified);
  const matches: Array<{ a: string; b: string; pair: string }> = [];
  const used = new Set<string>();
  for (const a of eligible) {
    if (used.has(a.userId)) continue;
    const b = eligible.find(
      (c) => c.userId !== a.userId && !used.has(c.userId) && c.native === a.learning && c.learning === a.native,
    );
    if (b) {
      matches.push({ a: a.userId, b: b.userId, pair: `${a.native}<->${a.learning}` });
      used.add(a.userId);
      used.add(b.userId);
    }
  }
  return { matches, unmatched: eligible.filter((l) => !used.has(l.userId)).map((l) => l.userId) };
}

export function studyGroup(input: { language: string; members: string[]; maxSize?: number }) {
  const maxSize = input.maxSize ?? 8;
  return {
    language: input.language,
    members: input.members.slice(0, maxSize),
    waitlist: input.members.slice(maxSize),
    certificateNote: "Certificates only when earned and verified (Sky School credential), never for attendance alone.",
  };
}

/* ---------- Supplier dashboards + commission accounting ---------- */

export type SupplierOrder = { id: string; supplierId: string; grossCredits: number; status: "placed" | "fulfilled" | "refunded" | "disputed" };

/** Commission accounting in simulated credits; refunds reverse commission. */
export function supplierDashboard(orders: SupplierOrder[], supplierId: string, commissionPct = 10) {
  const mine = orders.filter((o) => o.supplierId === supplierId);
  const fulfilled = mine.filter((o) => o.status === "fulfilled");
  const refunded = mine.filter((o) => o.status === "refunded");
  const gross = fulfilled.reduce((sum, o) => sum + o.grossCredits, 0);
  const commission = Math.round(gross * (Math.max(0, Math.min(50, commissionPct)) / 100) * 100) / 100;
  return {
    supplierId,
    orders: mine.length,
    fulfilled: fulfilled.length,
    refunded: refunded.length,
    disputed: mine.filter((o) => o.status === "disputed").length,
    grossCredits: gross,
    commissionCredits: commission,
    netCredits: Math.round((gross - commission) * 100) / 100,
    note: "Simulated credits; commission splits to treasury/charity/burn per economy policy. No payouts wired.",
  };
}

/* ---------- SkyLive ---------- */

export type SkyLiveRoom = { id: string; host: string; title: string; capacity: number; viewers: number; moderators: string[]; agentModerator: boolean };

export function skyLiveRoomView(room: SkyLiveRoom) {
  return {
    ...room,
    fullnessPct: Math.round(Math.min(1, room.viewers / Math.max(1, room.capacity)) * 100),
    joinable: room.viewers < room.capacity,
    moderation: room.agentModerator
      ? "agent moderator (labeled) + human moderators; bans need human approval"
      : "human moderators",
    recordingNote: "Recording only with host + audience notice; no silent capture.",
  };
}

/* ---------- Operator Console ---------- */

export function operatorConsole(input: {
  users: number;
  openModeration: number;
  openAppeals: number;
  featureFlags: Array<{ flag: string; enabled: boolean; rolloutPct: number }>;
  components: Array<{ name: string; up: boolean }>;
  auditChainValid: boolean;
}) {
  const down = input.components.filter((c) => !c.up).map((c) => c.name);
  return {
    users: Math.max(0, input.users),
    queues: { moderation: input.openModeration, appeals: input.openAppeals },
    featureFlags: input.featureFlags,
    health: down.length === 0 ? "operational" : `degraded: ${down.join(", ")}`,
    auditChainValid: input.auditChainValid,
    accountability: "Every operator action is audit-logged with a named human; feature switches are reversible.",
  };
}

/* ---------- Background jobs (Redis design, in-process logic) ---------- */

export type Job = { id: string; kind: string; payload: Record<string, unknown>; attempts: number; maxAttempts: number; runAt: number; status: "queued" | "done" | "dead" };

export class JobQueue {
  private jobs: Job[] = [];
  private counter = 0;
  enqueue(kind: string, payload: Record<string, unknown>, runAt: number, maxAttempts = 3): Job {
    const job: Job = { id: `job-${++this.counter}`, kind, payload, attempts: 0, maxAttempts, runAt, status: "queued" };
    this.jobs.push(job);
    return job;
  }
  /** Claim due jobs; failures retry with exponential backoff, then dead-letter. */
  processDue(now: number, handler: (job: Job) => boolean): { done: string[]; retried: string[]; dead: string[] } {
    const done: string[] = [];
    const retried: string[] = [];
    const dead: string[] = [];
    for (const job of this.jobs.filter((j) => j.status === "queued" && j.runAt <= now)) {
      job.attempts += 1;
      if (handler(job)) {
        job.status = "done";
        done.push(job.id);
      } else if (job.attempts >= job.maxAttempts) {
        job.status = "dead";
        dead.push(job.id);
      } else {
        job.runAt = now + 1000 * 2 ** job.attempts;
        retried.push(job.id);
      }
    }
    return { done, retried, dead };
  }
  stats() {
    return {
      queued: this.jobs.filter((j) => j.status === "queued").length,
      done: this.jobs.filter((j) => j.status === "done").length,
      dead: this.jobs.filter((j) => j.status === "dead").length,
      note: "In-process logic; Redis/BullMQ transport is phased infra (docs/TECHNOLOGY.md).",
    };
  }
}

/* ---------- Low-power mode ---------- */

export function lowPowerPlan(input: { batteryPct: number; userEnabled: boolean }) {
  const active = input.userEnabled || input.batteryPct <= 20;
  return {
    active,
    animations: active ? "reduced" : "full",
    pollingMs: active ? 30000 : 5000,
    mediaAutoplay: !active,
    agentActivityRefresh: active ? "batched" : "live",
    note: "Low-power mode never disables safety, approvals, or quiet hours.",
  };
}
