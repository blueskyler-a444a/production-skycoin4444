/**
 * Frontier modules for Skycoin4444. Simulated/testnet only.
 *
 * Implemented here with tests:
 * 1. Selective-disclosure credentials via salted hash commitments +
 *    issuer HMAC signatures + nullifiers. This is a cryptographic
 *    commitment abstraction, NOT a zero-knowledge circuit: the verifier
 *    learns disclosed claims, hidden claims stay hidden behind salted
 *    commitments. A real ZK circuit is a roadmap phase (see
 *    FRONTIER_ROADMAP.md).
 * 2. Agents hiring agents: escrow in simulated credits, delivery,
 *    release/refund, dispute resolution with arbiter split, and agent
 *    reputation derived from audited outcomes.
 * 3. Proof-of-personhood challenge flow without government ID:
 *    challenge/response + one-credential-per-nullifier registry.
 *    Heuristic layer, clearly labeled; not a biometric system.
 * Plus: paper prediction markets, anti-whale DAO voting simulation,
 * content-addressed storage ids, hash-chained charity/moderation
 * transparency logs with appeals, HOPE memory with export/delete,
 * on-device vs cloud routing policy, and scam/bot detection heuristics.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const sha256 = (input: string) => createHash("sha256").update(input).digest("hex");
const hmac = (key: string, input: string) => createHmac("sha256", key).update(input).digest("hex");
const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/* ---------- 1. Selective-disclosure credentials ---------- */

export type Credential = {
  issuer: string;
  commitments: Record<string, string>;
  signature: string;
  issuedAt: number;
};

export type CredentialPresentation = {
  credential: Credential;
  disclosed: Record<string, { value: string; salt: string }>;
  nullifier: string;
  context: string;
};

export function issueCredential(
  issuer: string,
  issuerSecret: string,
  claims: Record<string, string>,
): { credential: Credential; salts: Record<string, string> } {
  const salts: Record<string, string> = {};
  const commitments: Record<string, string> = {};
  for (const [name, value] of Object.entries(claims)) {
    salts[name] = randomBytes(16).toString("hex");
    commitments[name] = sha256(`${salts[name]}:${name}:${value}`);
  }
  const issuedAt = Date.now();
  const signature = hmac(issuerSecret, JSON.stringify({ issuer, commitments, issuedAt }));
  return { credential: { issuer, commitments, signature, issuedAt }, salts };
}

export function presentCredential(
  credential: Credential,
  claims: Record<string, string>,
  salts: Record<string, string>,
  disclose: string[],
  holderSecret: string,
  context: string,
): CredentialPresentation {
  const disclosed: CredentialPresentation["disclosed"] = {};
  for (const name of disclose) {
    if (!(name in claims) || !(name in salts)) throw new Error(`Cannot disclose unknown claim ${name}`);
    disclosed[name] = { value: claims[name]!, salt: salts[name]! };
  }
  return { credential, disclosed, context, nullifier: hmac(holderSecret, `nullifier:${context}`) };
}

export function verifyPresentation(
  presentation: CredentialPresentation,
  issuerSecret: string,
  usedNullifiers: Set<string>,
): { ok: boolean; reason?: string } {
  const { credential, disclosed, nullifier } = presentation;
  const expected = hmac(issuerSecret, JSON.stringify({
    issuer: credential.issuer, commitments: credential.commitments, issuedAt: credential.issuedAt,
  }));
  if (!safeEqual(expected, credential.signature)) return { ok: false, reason: "Bad issuer signature." };
  for (const [name, { value, salt }] of Object.entries(disclosed)) {
    if (credential.commitments[name] !== sha256(`${salt}:${name}:${value}`)) {
      return { ok: false, reason: `Disclosed claim ${name} does not match its commitment.` };
    }
  }
  if (usedNullifiers.has(nullifier)) return { ok: false, reason: "Nullifier already used in this context (replay/double-claim)." };
  usedNullifiers.add(nullifier);
  return { ok: true };
}

/* ---------- 2. Agents hiring agents: escrow + reputation ---------- */

export type AgentJob = {
  id: string;
  hirer: string;
  worker: string;
  amount: number;
  status: "escrowed" | "delivered" | "released" | "refunded" | "disputed" | "resolved";
  deliverable?: string;
};

export class AgentEscrow {
  private balances = new Map<string, number>();
  private jobs = new Map<string, AgentJob>();
  private outcomes = new Map<string, { completed: number; disputed: number; refunded: number }>();
  private counter = 0;

  fund(agent: string, amount: number): void {
    this.balances.set(agent, this.balance(agent) + amount);
  }
  balance(agent: string): number {
    return this.balances.get(agent) ?? 0;
  }
  private outcome(agent: string) {
    const record = this.outcomes.get(agent) ?? { completed: 0, disputed: 0, refunded: 0 };
    this.outcomes.set(agent, record);
    return record;
  }

  hire(hirer: string, worker: string, amount: number): AgentJob {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("Escrow amount must be positive whole credits.");
    if (hirer === worker) throw new Error("An agent cannot hire itself.");
    if (this.balance(hirer) < amount) throw new Error("Insufficient simulated credits for escrow.");
    this.balances.set(hirer, this.balance(hirer) - amount);
    const job: AgentJob = { id: `job-${++this.counter}`, hirer, worker, amount, status: "escrowed" };
    this.jobs.set(job.id, job);
    return job;
  }

  deliver(jobId: string, deliverable: string): AgentJob {
    const job = this.mustJob(jobId);
    if (job.status !== "escrowed") throw new Error(`Job is ${job.status}, cannot deliver.`);
    job.status = "delivered";
    job.deliverable = deliverable;
    return job;
  }

  release(jobId: string): AgentJob {
    const job = this.mustJob(jobId);
    if (job.status !== "delivered") throw new Error(`Job is ${job.status}, cannot release.`);
    job.status = "released";
    this.balances.set(job.worker, this.balance(job.worker) + job.amount);
    this.outcome(job.worker).completed += 1;
    return job;
  }

  refund(jobId: string): AgentJob {
    const job = this.mustJob(jobId);
    if (job.status !== "escrowed" && job.status !== "delivered") throw new Error(`Job is ${job.status}, cannot refund.`);
    job.status = "refunded";
    this.balances.set(job.hirer, this.balance(job.hirer) + job.amount);
    this.outcome(job.worker).refunded += 1;
    return job;
  }

  dispute(jobId: string): AgentJob {
    const job = this.mustJob(jobId);
    if (job.status !== "delivered") throw new Error(`Job is ${job.status}, cannot dispute.`);
    job.status = "disputed";
    this.outcome(job.worker).disputed += 1;
    return job;
  }

  /** Arbiter splits escrow: workerPct 0..100 to worker, rest to hirer. */
  resolveDispute(jobId: string, workerPct: number): AgentJob {
    const job = this.mustJob(jobId);
    if (job.status !== "disputed") throw new Error(`Job is ${job.status}, not disputed.`);
    if (!(workerPct >= 0 && workerPct <= 100)) throw new Error("workerPct must be 0..100.");
    const toWorker = Math.floor((job.amount * workerPct) / 100);
    this.balances.set(job.worker, this.balance(job.worker) + toWorker);
    this.balances.set(job.hirer, this.balance(job.hirer) + (job.amount - toWorker));
    job.status = "resolved";
    if (workerPct >= 50) this.outcome(job.worker).completed += 1;
    return job;
  }

  /** 0..1 reputation from audited outcomes; new agents start neutral 0.5. */
  reputation(agent: string): number {
    const o = this.outcomes.get(agent);
    if (!o || o.completed + o.disputed + o.refunded === 0) return 0.5;
    return o.completed / (o.completed + o.disputed + o.refunded);
  }

  private mustJob(jobId: string): AgentJob {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Unknown job ${jobId}`);
    return job;
  }
}

/* ---------- 3. Proof of personhood (no government ID) ---------- */

export type PersonhoodChallenge = { id: string; nonce: string; prompt: string; issuedAt: number; expiresAt: number };

export class PersonhoodRegistry {
  private challenges = new Map<string, PersonhoodChallenge & { expected: string }>();
  private claimedNullifiers = new Set<string>();
  private counter = 0;

  issueChallenge(): PersonhoodChallenge {
    const a = 2 + Math.floor(Math.random() * 8);
    const b = 2 + Math.floor(Math.random() * 8);
    const challenge = {
      id: `pop-${++this.counter}`,
      nonce: randomBytes(12).toString("hex"),
      prompt: `What is ${a} + ${b}? Answer with the number only.`,
      issuedAt: Date.now(),
      expiresAt: Date.now() + 5 * 60_000,
      expected: String(a + b),
    };
    this.challenges.set(challenge.id, challenge);
    const { expected: _expected, ...publicChallenge } = challenge;
    return publicChallenge;
  }

  /**
   * Verify a challenge answer and claim one personhood credential per
   * holder nullifier. Heuristic Sybil resistance only; production would
   * layer rate limits, device attestation, and social vouching (roadmap).
   */
  claim(challengeId: string, answer: string, holderSecret: string): { ok: boolean; reason?: string; nullifier?: string } {
    const challenge = this.challenges.get(challengeId);
    if (!challenge) return { ok: false, reason: "Unknown challenge." };
    this.challenges.delete(challengeId); // single-use either way
    if (Date.now() > challenge.expiresAt) return { ok: false, reason: "Challenge expired." };
    if (answer.trim() !== challenge.expected) return { ok: false, reason: "Wrong answer." };
    const nullifier = hmac(holderSecret, "personhood:v1");
    if (this.claimedNullifiers.has(nullifier)) return { ok: false, reason: "This holder already claimed personhood." };
    this.claimedNullifiers.add(nullifier);
    return { ok: true, nullifier };
  }
}

/* ---------- More frontier primitives ---------- */

/** Paper prediction market: constant-product-ish share pricing, simulated. */
export class PaperPredictionMarket {
  private yesPool: number;
  private noPool: number;
  constructor(seedLiquidity = 1000) {
    this.yesPool = seedLiquidity;
    this.noPool = seedLiquidity;
  }
  priceYes(): number {
    return this.noPool / (this.yesPool + this.noPool);
  }
  buy(side: "yes" | "no", amount: number): { shares: number; price: number } {
    if (!(amount > 0)) throw new Error("Amount must be positive.");
    const price = side === "yes" ? this.priceYes() : 1 - this.priceYes();
    if (side === "yes") this.noPool += amount; else this.yesPool += amount;
    return { shares: amount / price, price };
  }
}

/** Anti-whale DAO tally: quadratic (sqrt) weight with a hard cap. */
export function daoTally(votes: Array<{ voter: string; balance: number; support: boolean }>, cap = 100): { forWeight: number; againstWeight: number; passed: boolean } {
  let forWeight = 0;
  let againstWeight = 0;
  const seen = new Set<string>();
  for (const vote of votes) {
    if (seen.has(vote.voter)) continue;
    seen.add(vote.voter);
    const weight = Math.min(cap, Math.sqrt(Math.max(0, vote.balance)));
    if (vote.support) forWeight += weight; else againstWeight += weight;
  }
  return { forWeight, againstWeight, passed: forWeight > againstWeight };
}

/** Content-addressed storage id (sha256 CID-style) + verification. */
export function contentId(content: string): string {
  return `sky-cid:${sha256(content)}`;
}
export function verifyContent(content: string, id: string): boolean {
  return safeEqual(contentId(content), id);
}

/** Hash-chained transparency log (charity ledger / moderation log). */
export class TransparencyLog {
  readonly entries: Array<{ index: number; data: string; prevHash: string; hash: string; at: number }> = [];
  append(data: string): string {
    const prevHash = this.entries.at(-1)?.hash ?? "genesis";
    const hash = sha256(`${prevHash}:${data}`);
    this.entries.push({ index: this.entries.length, data, prevHash, hash, at: Date.now() });
    return hash;
  }
  verify(): boolean {
    let prevHash = "genesis";
    for (const entry of this.entries) {
      if (entry.prevHash !== prevHash || entry.hash !== sha256(`${prevHash}:${entry.data}`)) return false;
      prevHash = entry.hash;
    }
    return true;
  }
}

/** HOPE long-term memory with user export/delete controls. */
export class HopeMemory {
  private store = new Map<string, Array<{ id: number; text: string; at: number }>>();
  private counter = 0;
  remember(userId: string, text: string): number {
    const id = ++this.counter;
    const list = this.store.get(userId) ?? [];
    list.push({ id, text, at: Date.now() });
    this.store.set(userId, list);
    return id;
  }
  exportUser(userId: string): string {
    return JSON.stringify({ userId, memories: this.store.get(userId) ?? [] }, null, 2);
  }
  deleteMemory(userId: string, id: number): boolean {
    const list = this.store.get(userId) ?? [];
    const next = list.filter((m) => m.id !== id);
    this.store.set(userId, next);
    return next.length !== list.length;
  }
  deleteAll(userId: string): void {
    this.store.delete(userId);
  }
  count(userId: string): number {
    return this.store.get(userId)?.length ?? 0;
  }
}

/** On-device vs cloud routing: sensitive or small tasks stay local. */
export function routeInference(input: { sensitivity: "low" | "high"; estimatedTokens: number; offline: boolean }): "on-device" | "cloud" {
  if (input.offline || input.sensitivity === "high" || input.estimatedTokens <= 512) return "on-device";
  return "cloud";
}

const SCAM_PATTERNS = [
  /send (me )?(crypto|btc|eth|money) (first|now)/i,
  /guaranteed (returns|profit)/i,
  /verify your (wallet|seed|password)/i,
  /gift card/i,
  /wire transfer/i,
  /off[- ]platform/i,
];

/** Marketplace scam/phishing heuristic score 0..1 with reasons. */
export function scamScore(text: string): { score: number; reasons: string[] } {
  const reasons = SCAM_PATTERNS.filter((p) => p.test(text)).map((p) => `Matches ${p.source}`);
  return { score: Math.min(1, reasons.length * 0.34), reasons };
}

/** Bot/deepfake-account heuristic from behavior signals. */
export function botScore(signals: { accountAgeDays: number; postsPerHour: number; duplicateRatio: number; hasProfilePhoto: boolean }): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (signals.accountAgeDays < 1) { score += 0.3; reasons.push("Account under a day old."); }
  if (signals.postsPerHour > 20) { score += 0.3; reasons.push("Posting faster than a human cadence."); }
  if (signals.duplicateRatio > 0.5) { score += 0.3; reasons.push("Mostly duplicate content."); }
  if (!signals.hasProfilePhoto) { score += 0.1; reasons.push("No profile photo."); }
  return { score: Math.min(1, Math.round(score * 100) / 100), reasons };
}
