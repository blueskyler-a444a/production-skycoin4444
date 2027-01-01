/**
 * Skycoin4444 missing-technology layer.
 *
 * Feasible domain logic implemented here; heavy infrastructure is
 * phased design in docs/TECHNOLOGY.md. Everything is simulated /
 * testnet only: no mainnet, real funds, custody, or live trading.
 *
 * Areas: real-time presence/activity, offline-first sync + conflict
 * resolution, push quiet hours, voice/multimodal HOPE interface
 * contracts, on-device vs cloud AI routing, verifiable computation
 * (signed agent receipts, hash-chained audit), ZK upgrade path,
 * account abstraction / smart wallets (testnet design, agent session
 * keys with caps, social recovery, programmable escrow), federation
 * (ActivityPub shapes, portable identity, content-addressed pinning),
 * user-controlled recommendations, anti-sybil/personhood v2,
 * observability/reliability, security program, data portability.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { contentId } from "./frontier";

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const sha256hex = (s: string) => createHash("sha256").update(s).digest("hex");

/* ---------- Real-time presence & activity ---------- */

export type Presence = { userId: string; status: "online" | "away" | "offline"; lastSeenAt: number; area?: string };

export function presenceView(people: Presence[], now: number, awayAfterMs = 5 * 60000) {
  return people.map((p) => ({
    userId: p.userId,
    status: p.status === "offline" || now - p.lastSeenAt > awayAfterMs * 12
      ? "offline"
      : now - p.lastSeenAt > awayAfterMs
        ? "away"
        : p.status,
    area: p.area ?? null,
    note: "Presence is opt-in; invisible mode always available.",
  }));
}

export type ActivityEvent = { id: string; actor: string; actorIsAgent: boolean; kind: string; at: number };

/** Activity stream: newest first, per-actor cap so agents never flood humans out. */
export function activityStream(events: ActivityEvent[], limit = 30, perActorCap = 5) {
  const counts = new Map<string, number>();
  return [...events]
    .sort((a, b) => b.at - a.at)
    .filter((e) => {
      const n = (counts.get(e.actor) ?? 0) + 1;
      counts.set(e.actor, n);
      return n <= perActorCap;
    })
    .slice(0, Math.max(0, limit))
    .map((e) => ({ ...e, actorLabel: e.actorIsAgent ? `${e.actor} (AI agent)` : e.actor }));
}

/* ---------- Offline-first sync & conflict resolution ---------- */

export type SyncRecord = { id: string; version: number; updatedAt: number; deviceId: string; deleted?: boolean; data: Record<string, unknown> };

/**
 * Last-writer-wins with deterministic tie-breaks (version, then
 * updatedAt, then deviceId) so every device converges to the same
 * winner. Tombstones win ties — deletions must not resurrect.
 */
export function resolveConflict(local: SyncRecord, remote: SyncRecord): { winner: SyncRecord; reason: string } {
  if (local.id !== remote.id) throw new Error("Cannot resolve records with different ids.");
  if (local.version !== remote.version) {
    return local.version > remote.version
      ? { winner: local, reason: "higher version" }
      : { winner: remote, reason: "higher version" };
  }
  if (Boolean(local.deleted) !== Boolean(remote.deleted)) {
    return local.deleted ? { winner: local, reason: "tombstone wins tie" } : { winner: remote, reason: "tombstone wins tie" };
  }
  if (local.updatedAt !== remote.updatedAt) {
    return local.updatedAt > remote.updatedAt
      ? { winner: local, reason: "later update" }
      : { winner: remote, reason: "later update" };
  }
  return local.deviceId >= remote.deviceId
    ? { winner: local, reason: "device id tie-break" }
    : { winner: remote, reason: "device id tie-break" };
}

export function mergeSyncSets(local: SyncRecord[], remote: SyncRecord[]): SyncRecord[] {
  const byId = new Map<string, SyncRecord>();
  for (const record of [...local, ...remote]) {
    const existing = byId.get(record.id);
    byId.set(record.id, existing ? resolveConflict(existing, record).winner : record);
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/* ---------- Push notifications with quiet hours ---------- */

export function pushDecision(input: {
  category: "approval" | "quest" | "social" | "system";
  localHour: number;
  quietStartHour?: number;
  quietEndHour?: number;
  sentToday: number;
  dailyCap?: number;
}): { send: boolean; reason: string } {
  const start = input.quietStartHour ?? 22;
  const end = input.quietEndHour ?? 7;
  const hour = ((input.localHour % 24) + 24) % 24;
  const inQuiet = start <= end ? hour >= start && hour < end : hour >= start || hour < end;
  // Approvals and system safety notices break quiet hours; fun never does.
  if (inQuiet && input.category !== "approval" && input.category !== "system") {
    return { send: false, reason: "quiet hours — held until morning" };
  }
  if (input.sentToday >= (input.dailyCap ?? 6) && input.category !== "approval") {
    return { send: false, reason: "daily notification cap reached" };
  }
  return { send: true, reason: inQuiet ? "urgent category breaks quiet hours" : "within preferences" };
}

/* ---------- Voice / multimodal HOPE contracts ---------- */

export type HopeModality = "text" | "voice" | "image" | "screen";

export function hopeModalityPlan(input: { requested: HopeModality; onDeviceAvailable: boolean; sensitivity: "low" | "high"; consentToCloud: boolean }) {
  const route = routeAiInference({ sensitivity: input.sensitivity, modality: input.requested, onDeviceAvailable: input.onDeviceAvailable, consentToCloud: input.consentToCloud });
  return {
    modality: input.requested,
    route,
    transcriptAlwaysShown: input.requested === "voice",
    label: "HOPE AI — actions still require your confirmation",
    accessibility: "Captions/transcripts for voice, alt text for image answers, full text fallback.",
  };
}

/* ---------- On-device vs cloud AI routing ---------- */

export function routeAiInference(input: {
  sensitivity: "low" | "high";
  modality: HopeModality;
  onDeviceAvailable: boolean;
  consentToCloud: boolean;
}): "on-device" | "cloud" | "refuse" {
  if (input.sensitivity === "high") {
    // Sensitive content never leaves the device without explicit consent.
    if (input.onDeviceAvailable) return "on-device";
    return input.consentToCloud ? "cloud" : "refuse";
  }
  if (input.modality === "image" || input.modality === "screen") {
    return input.consentToCloud ? "cloud" : input.onDeviceAvailable ? "on-device" : "refuse";
  }
  return input.onDeviceAvailable ? "on-device" : input.consentToCloud ? "cloud" : "refuse";
}

/* ---------- Verifiable computation: signed agent receipts ---------- */

export type AgentReceipt = {
  agentId: string;
  taskId: string;
  inputHash: string;
  outputHash: string;
  policyDecision: "autonomous" | "approved" | "rejected";
  at: number;
  signature: string;
};

/**
 * HMAC-signed receipts (server-key demo). Production path: agent-held
 * Ed25519 keys + public verification (docs/TECHNOLOGY.md). A receipt
 * proves what ran, on what input, under which policy decision.
 */
export function signAgentReceipt(
  input: Omit<AgentReceipt, "signature" | "inputHash" | "outputHash"> & { input: string; output: string },
  signingKey: string,
): AgentReceipt {
  if (!signingKey || signingKey.length < 16) throw new Error("Signing key too short.");
  const base = {
    agentId: input.agentId,
    taskId: input.taskId,
    inputHash: sha256hex(input.input),
    outputHash: sha256hex(input.output),
    policyDecision: input.policyDecision,
    at: input.at,
  };
  const signature = createHmac("sha256", signingKey).update(JSON.stringify(base)).digest("hex");
  return { ...base, signature };
}

export function verifyAgentReceipt(receipt: AgentReceipt, signingKey: string): boolean {
  const { signature, ...base } = receipt;
  const expected = createHmac("sha256", signingKey).update(JSON.stringify(base)).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Hash-chained audit: tampering with any entry breaks every later link. */
export class AuditChain {
  private entries: Array<{ index: number; data: string; prevHash: string; hash: string }> = [];
  append(data: string): string {
    const prevHash = this.entries.at(-1)?.hash ?? "genesis";
    const hash = sha256hex(`${prevHash}:${data}`);
    this.entries.push({ index: this.entries.length, data, prevHash, hash });
    return hash;
  }
  verify(): boolean {
    let prevHash = "genesis";
    for (const entry of this.entries) {
      if (entry.prevHash !== prevHash || entry.hash !== sha256hex(`${prevHash}:${entry.data}`)) return false;
      prevHash = entry.hash;
    }
    return true;
  }
  get length(): number {
    return this.entries.length;
  }
  snapshot() {
    return [...this.entries];
  }
}

/* ---------- ZK upgrade path ---------- */

export const ZK_UPGRADE_PATH = [
  { phase: 0, name: "Commitments + nullifiers (shipped)", detail: "Salted commitments, selective disclosure, replay guard. Labeled honestly: not a ZK circuit." },
  { phase: 1, name: "Range/membership proofs", detail: "Bulletproofs-style range proofs for karma/age bands without revealing values." },
  { phase: 2, name: "Circuit credentials", detail: "Groth16/PLONK credential presentation circuit; trusted-setup choice documented before any ceremony." },
  { phase: 3, name: "Recursive aggregation", detail: "Batch verification for agent receipts and charity chain checkpoints." },
] as const;

export function zkPhaseGate(currentPhase: number, requestedPhase: number): { allowed: boolean; reason: string } {
  if (requestedPhase <= currentPhase) return { allowed: true, reason: "Already at or past this phase." };
  if (requestedPhase === currentPhase + 1) return { allowed: true, reason: "Next phase; requires audit before production claims." };
  return { allowed: false, reason: "Phases ship in order; no skipping to circuit claims." };
}

/* ---------- Account abstraction / smart wallets (testnet design) ---------- */

export type SessionKey = {
  id: string;
  agentId: string;
  /** Simulated-credit cap per action and per day. */
  perActionCap: number;
  dailyCap: number;
  spentToday: number;
  expiresAt: number;
  allowedActions: string[];
  revoked: boolean;
};

/** Agent session keys: scoped, capped, expiring, revocable. Testnet/simulated only. */
export function evaluateSessionKeyAction(key: SessionKey, input: { action: string; amount: number; now: number }) {
  const reasons: string[] = [];
  if (key.revoked) reasons.push("session key revoked");
  if (input.now > key.expiresAt) reasons.push("session key expired");
  if (!key.allowedActions.includes(input.action)) reasons.push(`action ${input.action} not in scope`);
  if (input.amount > key.perActionCap) reasons.push("over per-action cap — human approval required");
  if (key.spentToday + input.amount > key.dailyCap) reasons.push("over daily cap — human approval required");
  return {
    allowed: reasons.length === 0,
    reasons,
    network: "testnet-simulated",
    note: "Gasless UX via paymaster design (testnet only). No mainnet, no real funds, ever, without a separate explicit decision.",
  };
}

export type EscrowRule = { milestone: string; releasePct: number; requires: "delivery" | "approval" | "timeout" };

/** Programmable escrow: milestone releases must sum to exactly 100%. */
export function validateProgrammableEscrow(rules: EscrowRule[]): { valid: boolean; totalPct: number; errors: string[] } {
  const totalPct = rules.reduce((sum, r) => sum + r.releasePct, 0);
  const errors: string[] = [];
  if (rules.length === 0) errors.push("at least one milestone required");
  if (Math.abs(totalPct - 100) > 0.001) errors.push(`releases sum to ${totalPct}%, must be 100%`);
  if (rules.some((r) => r.releasePct <= 0)) errors.push("every milestone must release a positive share");
  if (new Set(rules.map((r) => r.milestone)).size !== rules.length) errors.push("milestone names must be unique");
  return { valid: errors.length === 0, totalPct, errors };
}

/* ---------- Federation: ActivityPub shapes, portable identity, pinning ---------- */

export function activityPubActor(input: { username: string; domain: string; displayName: string; publicKeyPem?: string }) {
  const id = `https://${input.domain}/users/${input.username}`;
  return {
    "@context": ["https://www.w3.org/ns/activitystreams", "https://w3id.org/security/v1"],
    id,
    type: "Person",
    preferredUsername: input.username,
    name: input.displayName,
    inbox: `${id}/inbox`,
    outbox: `${id}/outbox`,
    followers: `${id}/followers`,
    ...(input.publicKeyPem ? { publicKey: { id: `${id}#main-key`, owner: id, publicKeyPem: input.publicKeyPem } } : {}),
    note: "Design shape only; transport + HTTP signatures are phased (docs/TECHNOLOGY.md).",
  };
}

export function activityPubNote(input: { actorId: string; content: string; publishedAt: string; attachmentSku?: string }) {
  return {
    "@context": "https://www.w3.org/ns/activitystreams",
    type: "Create",
    actor: input.actorId,
    published: input.publishedAt,
    object: {
      type: "Note",
      attributedTo: input.actorId,
      content: input.content,
      ...(input.attachmentSku ? { attachment: [{ type: "Link", href: `skycoin4444://shop/${input.attachmentSku}`, name: "Shop attachment (simulated credits)" }] } : {}),
    },
  };
}

export function pinningPlan(contents: string[], replicas = 3) {
  return contents.map((content) => ({
    cid: contentId(content),
    replicas: Math.max(1, Math.min(10, replicas)),
    status: "pin-requested",
    note: "Content-addressed; any holder can verify integrity. Pinning service integration is phased.",
  }));
}

/* ---------- User-controlled recommendations ---------- */

export type RecommendationWeights = { recency: number; helpfulness: number; local: number; creatorDiversity: number; agentContent: number };

export const DEFAULT_RECOMMENDATION_WEIGHTS: RecommendationWeights = {
  recency: 0.3, helpfulness: 0.35, local: 0.2, creatorDiversity: 0.1, agentContent: 0.05,
};

export type Recommendable = { id: string; ageHours: number; helpfulVotes: number; isLocal: boolean; authorIsAgent: boolean; authorSeenCount: number };

/** Sliders the user controls, with a plain-language explanation per item. */
export function recommend(items: Recommendable[], weights: RecommendationWeights = DEFAULT_RECOMMENDATION_WEIGHTS) {
  const w = {
    recency: clamp01(weights.recency),
    helpfulness: clamp01(weights.helpfulness),
    local: clamp01(weights.local),
    creatorDiversity: clamp01(weights.creatorDiversity),
    agentContent: clamp01(weights.agentContent),
  };
  return items
    .map((item) => {
      const parts = {
        recency: w.recency * clamp01(1 - item.ageHours / 72),
        helpfulness: w.helpfulness * clamp01(item.helpfulVotes / 50),
        local: w.local * (item.isLocal ? 1 : 0),
        diversity: w.creatorDiversity * clamp01(1 - item.authorSeenCount / 5),
        agent: item.authorIsAgent ? w.agentContent : w.agentContent * 0.5,
      };
      const score = Object.values(parts).reduce((a, b) => a + b, 0);
      const top = Object.entries(parts).sort((a, b) => b[1] - a[1])[0]![0];
      return { id: item.id, score: Math.round(score * 1000) / 1000, explanation: `Ranked mainly by ${top} (your slider settings).` };
    })
    .sort((a, b) => b.score - a.score);
}

/* ---------- Anti-sybil / personhood v2 ---------- */

export function personhoodV2Score(signals: {
  challengePassed: boolean;
  accountAgeDays: number;
  uniqueDeviceAttestation: boolean;
  communityVouches: number;
  duplicateNullifier: boolean;
}): { score: number; tier: "unverified" | "basic" | "strong"; reasons: string[] } {
  const reasons: string[] = [];
  if (signals.duplicateNullifier) return { score: 0, tier: "unverified", reasons: ["duplicate personhood nullifier — one credential per human"] };
  let score = 0;
  if (signals.challengePassed) { score += 0.4; reasons.push("challenge passed"); }
  if (signals.uniqueDeviceAttestation) { score += 0.25; reasons.push("device attestation"); }
  score += 0.2 * clamp01(signals.accountAgeDays / 90);
  if (signals.accountAgeDays >= 30) reasons.push("established account");
  score += 0.15 * clamp01(signals.communityVouches / 3);
  if (signals.communityVouches > 0) reasons.push(`${signals.communityVouches} community vouches`);
  score = clamp01(score);
  return { score: Math.round(score * 100) / 100, tier: score >= 0.75 ? "strong" : score >= 0.4 ? "basic" : "unverified", reasons };
}

/* ---------- Observability / reliability ---------- */

export const PERF_BUDGETS = {
  homeInteractiveMs: 2500,
  shopSearchMs: 300,
  messageSendMs: 500,
  apiP95Ms: 400,
  bundleKbGzip: 350,
} as const;

export function perfBudgetCheck(measured: Partial<Record<keyof typeof PERF_BUDGETS, number>>) {
  return Object.entries(PERF_BUDGETS).map(([key, budget]) => {
    const value = measured[key as keyof typeof PERF_BUDGETS];
    return { metric: key, budget, measured: value ?? null, ok: value === undefined ? null : value <= budget };
  });
}

export function featureFlag(input: { flag: string; enabled: boolean; rolloutPct: number; userId: string }): boolean {
  if (!input.enabled) return false;
  const bucket = parseInt(sha256hex(`${input.flag}:${input.userId}`).slice(0, 8), 16) % 100;
  return bucket < Math.max(0, Math.min(100, input.rolloutPct));
}

export function statusPage(components: Array<{ name: string; up: boolean; latencyMs: number }>) {
  const down = components.filter((c) => !c.up);
  return {
    overall: down.length === 0 ? "operational" : down.length === components.length ? "major-outage" : "degraded",
    components,
    note: "Public status, honest incidents, no silent degradations.",
  };
}

/* ---------- Security program ---------- */

export const SECURITY_PROGRAM = {
  threatModel: "docs/TECHNOLOGY.md#security-program",
  dependencyScanning: "CI audit on every PR; pinned lockfile; no install scripts from untrusted packages without review.",
  bugBounty: {
    design: "Scope: auth, identity, escrow logic, agent policy bypass, privacy leaks. Safe harbor for good-faith research. Rewards in recognition + simulated credits until a funded program exists — never promised cash we cannot pay.",
    severityTiers: ["critical: auth/policy bypass, privacy breach", "high: escrow/accounting manipulation", "medium: stored XSS, rate-limit bypass", "low: information disclosure"],
  },
  incidentResponse: [
    "Detect + declare (status page within 1h of confirmation)",
    "Contain: kill switches for agents, feature flags off, session revocation",
    "Eradicate + recover from hash-chained audit evidence",
    "Postmortem published with timeline and fixes",
  ],
} as const;

/* ---------- Data portability / export ---------- */

export function exportManifest(input: { userId: string; counts: Record<string, number> }) {
  const sections = Object.entries(input.counts).map(([section, count]) => ({
    section,
    count: Math.max(0, count),
    formats: ["json", "csv"],
  }));
  return {
    userId: input.userId,
    sections,
    manifestId: contentId(`${input.userId}|${JSON.stringify(input.counts)}`),
    note: "Open formats, no lock-in: profile, posts, credentials, orders, charity history, HOPE memory (with delete).",
  };
}

export function toCsv(rows: Array<Record<string, string | number | boolean>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]!);
  const escape = (v: string | number | boolean) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((h) => escape(row[h] ?? "")).join(","))].join("\n");
}
