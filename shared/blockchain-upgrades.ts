/**
 * Blockchain / cryptocurrency upgrades for Skycoin4444.
 *
 * Domain logic + design guardrails only. Sepolia testnet (SKY444T) and
 * simulated credits only: this module deploys nothing, holds no keys,
 * custodies nothing, mints/transfers nothing on any chain, and never
 * touches mainnet. Token demand is utility-only — no price pumping, no
 * wash trading, no promised returns, no gambling mechanics. Mainnet,
 * payments, payouts and custody stay gated behind contract audits,
 * security review, legal counsel and Skyler's explicit written approval.
 */

export const SEPOLIA_CHAIN_ID = 11155111;
export const MAINNET_CHAIN_ID = 1;

export type ChainConfig = {
  chainId: number;
  simulatedCredits: boolean;
  realMoneyEnabled: boolean;
  paymentsEnabled: boolean;
  custodyEnabled: boolean;
  mintingEnabled: boolean;
  mainnetEnabled: boolean;
};

/** Fail closed: anything but Sepolia + simulation is rejected. */
export function validateChainConfig(cfg: ChainConfig): string[] {
  const errors: string[] = [];
  if (cfg.chainId !== SEPOLIA_CHAIN_ID) errors.push(`chainId must be Sepolia (${SEPOLIA_CHAIN_ID}), got ${cfg.chainId}`);
  if (cfg.chainId === MAINNET_CHAIN_ID) errors.push("mainnet is gated: audit + legal + Skyler explicit approval required");
  if (!cfg.simulatedCredits) errors.push("credits must be simulated/testnet only at this stage");
  if (cfg.realMoneyEnabled) errors.push("real money is gated");
  if (cfg.paymentsEnabled) errors.push("payments are gated");
  if (cfg.custodyEnabled) errors.push("custody is gated and undecided");
  if (cfg.mintingEnabled) errors.push("minting/transfers are gated");
  if (cfg.mainnetEnabled) errors.push("mainnetEnabled must be false until every safety gate passes");
  return errors;
}

/* ------------------------------------------------------------------ */
/* Smart wallet: passkeys + social recovery (design)                   */
/* ------------------------------------------------------------------ */

export type RecoveryPlan = {
  method: "passkey" | "pgp" | "social-recovery";
  guardians: string[];
  threshold: number; // e.g. 2-of-3
  seedPhraseRequired: boolean;
};

export function validateRecoveryPlan(plan: RecoveryPlan): string[] {
  const errors: string[] = [];
  if (plan.seedPhraseRequired) errors.push("design goal: no seed-phrase fear; passkey/PGP/social recovery instead");
  if (plan.method === "social-recovery") {
    if (plan.guardians.length < 3) errors.push("social recovery needs at least 3 guardians");
    if (plan.threshold < 2) errors.push("threshold must be at least 2");
    if (plan.threshold > plan.guardians.length) errors.push("threshold cannot exceed guardian count");
    if (new Set(plan.guardians).size !== plan.guardians.length) errors.push("guardians must be unique");
  }
  return errors;
}

/* ------------------------------------------------------------------ */
/* Gas abstraction: sponsored fees paid in simulated credits           */
/* ------------------------------------------------------------------ */

export type GasQuote = {
  action: string;
  estimatedGasUnits: number;
  sponsored: boolean;
  feeCredits: number;
  userPaysCredits: number;
  label: string;
};

const SPONSORED_ACTIONS = new Set(["onboarding", "first-quest", "charity-give", "course-enroll", "identity-verify"]);
export const MAX_SPONSORED_FEE_CREDITS = 25;
export const CREDIT_PER_1000_GAS = 1;

export function quoteGas(action: string, estimatedGasUnits: number): GasQuote {
  if (!Number.isFinite(estimatedGasUnits) || estimatedGasUnits <= 0) throw new Error("gas units must be positive");
  const feeCredits = Math.ceil((estimatedGasUnits / 1000) * CREDIT_PER_1000_GAS);
  const sponsored = SPONSORED_ACTIONS.has(action) && feeCredits <= MAX_SPONSORED_FEE_CREDITS;
  return {
    action,
    estimatedGasUnits,
    sponsored,
    feeCredits,
    userPaysCredits: sponsored ? 0 : feeCredits,
    label: sponsored
      ? "Fee sponsored by ecosystem (simulated credits, testnet)"
      : "Fee paid in simulated credits (testnet, no real value)",
  };
}

/* ------------------------------------------------------------------ */
/* Agent session keys: scoped, capped, expiring                        */
/* ------------------------------------------------------------------ */

export type SessionKey = {
  id: string;
  agentId: string;
  scopes: string[]; // e.g. ["shop:spend", "school:enroll"]
  perTxCapCredits: number;
  dailyCapCredits: number;
  spentTodayCredits: number;
  expiresAtMs: number;
  revoked: boolean;
};

const FORBIDDEN_SCOPES = ["custody", "mainnet", "mint", "payout", "withdraw", "admin"];

export function validateSessionKey(key: SessionKey, nowMs: number): string[] {
  const errors: string[] = [];
  if (key.revoked) errors.push("session key revoked");
  if (key.expiresAtMs <= nowMs) errors.push("session key expired");
  if (key.perTxCapCredits <= 0 || key.dailyCapCredits <= 0) errors.push("caps must be positive");
  if (key.perTxCapCredits > key.dailyCapCredits) errors.push("per-tx cap cannot exceed daily cap");
  for (const scope of key.scopes) {
    if (FORBIDDEN_SCOPES.some((f) => scope.toLowerCase().includes(f))) {
      errors.push(`scope "${scope}" does not exist: custody/mainnet/mint/payout scopes are never issued`);
    }
  }
  return errors;
}

export function authorizeSessionSpend(
  key: SessionKey,
  scope: string,
  amountCredits: number,
  nowMs: number,
): { ok: boolean; reason: string; key: SessionKey } {
  const errors = validateSessionKey(key, nowMs);
  if (errors.length) return { ok: false, reason: errors.join("; "), key };
  if (!key.scopes.includes(scope)) return { ok: false, reason: `scope ${scope} not granted to this session key`, key };
  if (amountCredits <= 0) return { ok: false, reason: "amount must be positive", key };
  if (amountCredits > key.perTxCapCredits) return { ok: false, reason: "exceeds per-transaction cap; human approval required", key };
  if (key.spentTodayCredits + amountCredits > key.dailyCapCredits)
    return { ok: false, reason: "exceeds daily cap; human approval required", key };
  return {
    ok: true,
    reason: "within scoped caps (simulated credits)",
    key: { ...key, spentTodayCredits: key.spentTodayCredits + amountCredits },
  };
}

/* ------------------------------------------------------------------ */
/* Address book, transaction previews, scam warnings                   */
/* ------------------------------------------------------------------ */

export type AddressBookEntry = { label: string; address: string; addedAtMs: number; verified: boolean };

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

export function isValidAddress(address: string): boolean {
  return ADDRESS_RE.test(address);
}

export function addAddressBookEntry(book: AddressBookEntry[], entry: AddressBookEntry): AddressBookEntry[] {
  if (!isValidAddress(entry.address)) throw new Error("invalid address format");
  if (!entry.label.trim()) throw new Error("label required");
  if (book.some((e) => e.address.toLowerCase() === entry.address.toLowerCase()))
    throw new Error("address already in book");
  return [...book, entry];
}

/** Lookalike check: same first/last chars, different middle — classic poisoning. */
export function isLookalike(a: string, b: string): boolean {
  if (a.toLowerCase() === b.toLowerCase()) return false;
  return (
    a.slice(0, 6).toLowerCase() === b.slice(0, 6).toLowerCase() &&
    a.slice(-4).toLowerCase() === b.slice(-4).toLowerCase()
  );
}

export type TxPreviewInput = {
  to: string;
  amountCredits: number;
  action: string;
  unlimitedApproval?: boolean;
  book: AddressBookEntry[];
  nowMs: number;
};

export type TxPreview = {
  summary: string;
  warnings: string[];
  requiresHumanConfirmation: boolean;
  simulated: true;
};

export function buildTxPreview(input: TxPreviewInput): TxPreview {
  const warnings: string[] = [];
  if (!isValidAddress(input.to)) warnings.push("Recipient address format is invalid.");
  const known = input.book.find((e) => e.address.toLowerCase() === input.to.toLowerCase());
  if (!known) warnings.push("Recipient is not in your address book. Double-check every character.");
  if (known && input.nowMs - known.addedAtMs < 24 * 60 * 60 * 1000)
    warnings.push("This address was added recently. Confirm it through a second channel.");
  if (input.book.some((e) => isLookalike(e.address, input.to)))
    warnings.push("WARNING: this address looks like a saved address but is different (possible address poisoning).");
  if (input.unlimitedApproval) warnings.push("WARNING: unlimited token approval requested. Prefer an exact-amount approval.");
  if (input.amountCredits > 1000) warnings.push("Large amount: human confirmation required.");
  return {
    summary: `${input.action}: ${input.amountCredits} simulated credits to ${known ? known.label : input.to} (Sepolia testnet, no real value)`,
    warnings,
    requiresHumanConfirmation: warnings.length > 0,
    simulated: true,
  };
}

/* ------------------------------------------------------------------ */
/* Token utility economy: issuance / burn / treasury / charity         */
/* Utility only. No price, no returns, no pumping fields by design.    */
/* ------------------------------------------------------------------ */

export type UtilityLedger = {
  totalIssued: number;
  burned: number;
  treasury: number;
  charityPool: number;
  circulating: number; // held by users/agents for utility spend
};

export const EMPTY_LEDGER: UtilityLedger = { totalIssued: 0, burned: 0, treasury: 0, charityPool: 0, circulating: 0 };

/** Invariant: issued = burned + treasury + charity + circulating. */
export function reconcileSupply(ledger: UtilityLedger): { ok: boolean; accounted: number; difference: number } {
  const accounted = ledger.burned + ledger.treasury + ledger.charityPool + ledger.circulating;
  return { ok: accounted === ledger.totalIssued, accounted, difference: ledger.totalIssued - accounted };
}

export type UtilityTxKind =
  | "issue-reward" // earned issuance (quests, learning, contribution)
  | "shop-fee" // fee sink: split burn/treasury/charity
  | "course-spend"
  | "agent-service-spend"
  | "creator-tool-spend"
  | "charity-give"
  | "charity-match"
  | "burn";

export type FeeSplit = { burnBps: number; treasuryBps: number; charityBps: number };
export const DEFAULT_FEE_SPLIT: FeeSplit = { burnBps: 4000, treasuryBps: 4000, charityBps: 2000 };

export function validateFeeSplit(split: FeeSplit): string[] {
  const errors: string[] = [];
  const total = split.burnBps + split.treasuryBps + split.charityBps;
  if (total !== 10000) errors.push(`fee split must sum to 10000 bps, got ${total}`);
  if ([split.burnBps, split.treasuryBps, split.charityBps].some((v) => v < 0)) errors.push("split values cannot be negative");
  return errors;
}

/** Fee sinks: where utility spend goes. Sinks create demand from use, never from speculation. */
export const FEE_SINKS: { kind: UtilityTxKind; description: string; split: FeeSplit }[] = [
  { kind: "shop-fee", description: "Marketplace/shop transaction fee", split: DEFAULT_FEE_SPLIT },
  { kind: "course-spend", description: "SkySchool course enrollment and certificates", split: { burnBps: 2000, treasuryBps: 6000, charityBps: 2000 } },
  { kind: "agent-service-spend", description: "Hiring agents / HOPE AI premium metering", split: { burnBps: 3000, treasuryBps: 5000, charityBps: 2000 } },
  { kind: "creator-tool-spend", description: "Creator Studio tools, SkyLive boosts, Dream Studio publishing", split: { burnBps: 2500, treasuryBps: 5500, charityBps: 2000 } },
];

function applySplit(ledger: UtilityLedger, amount: number, split: FeeSplit): UtilityLedger {
  const burn = Math.floor((amount * split.burnBps) / 10000);
  const charity = Math.floor((amount * split.charityBps) / 10000);
  const treasury = amount - burn - charity; // remainder to treasury keeps invariant exact
  return {
    ...ledger,
    circulating: ledger.circulating - amount,
    burned: ledger.burned + burn,
    charityPool: ledger.charityPool + charity,
    treasury: ledger.treasury + treasury,
  };
}

export function applyUtilityTx(
  ledger: UtilityLedger,
  kind: UtilityTxKind,
  amount: number,
  split: FeeSplit = DEFAULT_FEE_SPLIT,
): UtilityLedger {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("amount must be a positive integer of credits");
  const splitErrors = validateFeeSplit(split);
  if (splitErrors.length) throw new Error(splitErrors.join("; "));
  let next: UtilityLedger;
  switch (kind) {
    case "issue-reward":
      next = { ...ledger, totalIssued: ledger.totalIssued + amount, circulating: ledger.circulating + amount };
      break;
    case "shop-fee":
    case "course-spend":
    case "agent-service-spend":
    case "creator-tool-spend": {
      if (ledger.circulating < amount) throw new Error("insufficient circulating credits");
      const sink = FEE_SINKS.find((s) => s.kind === kind);
      next = applySplit(ledger, amount, sink ? sink.split : split);
      break;
    }
    case "charity-give":
      if (ledger.circulating < amount) throw new Error("insufficient circulating credits");
      next = { ...ledger, circulating: ledger.circulating - amount, charityPool: ledger.charityPool + amount };
      break;
    case "charity-match":
      if (ledger.treasury < amount) throw new Error("insufficient treasury for match");
      next = { ...ledger, treasury: ledger.treasury - amount, charityPool: ledger.charityPool + amount };
      break;
    case "burn":
      if (ledger.circulating < amount) throw new Error("insufficient circulating credits");
      next = { ...ledger, circulating: ledger.circulating - amount, burned: ledger.burned + amount };
      break;
    default:
      throw new Error(`unknown utility tx kind: ${kind}`);
  }
  const check = reconcileSupply(next);
  if (!check.ok) throw new Error(`supply reconciliation failed: difference ${check.difference}`);
  return next;
}

/** Issuance policy: earned-only, capped, transparent. No sale, no promises. */
export type IssuancePolicy = {
  maxIssuedPerDay: number;
  earnedOnly: true;
  saleEnabled: false;
  returnsPromised: false;
};

export const DEFAULT_ISSUANCE_POLICY: IssuancePolicy = {
  maxIssuedPerDay: 100000,
  earnedOnly: true,
  saleEnabled: false,
  returnsPromised: false,
};

export function validateIssuance(
  policy: IssuancePolicy,
  issuedToday: number,
  amount: number,
  reason: string,
): { ok: boolean; reason: string } {
  if (!reason.trim()) return { ok: false, reason: "issuance requires a public reason (quest, learning, contribution)" };
  if (amount <= 0) return { ok: false, reason: "amount must be positive" };
  if (issuedToday + amount > policy.maxIssuedPerDay)
    return { ok: false, reason: "daily issuance cap reached; transparency over inflation" };
  return { ok: true, reason: "earned issuance within policy (simulated credits)" };
}

/* ------------------------------------------------------------------ */
/* Anti-whale design + vesting/locks (design only, no sale)            */
/* ------------------------------------------------------------------ */

export function concentration(holdings: number[]): { topHolderShare: number; hhi: number; holders: number } {
  const total = holdings.reduce((a, b) => a + b, 0);
  if (total <= 0 || holdings.length === 0) return { topHolderShare: 0, hhi: 0, holders: 0 };
  const shares = holdings.map((h) => h / total);
  return {
    topHolderShare: Math.max(...shares),
    hhi: shares.reduce((a, s) => a + s * s, 0),
    holders: holdings.length,
  };
}

export const ANTI_WHALE = {
  maxGovernanceWeightShare: 0.05, // sqrt weighting + cap; see governanceWeight
  concentrationAlertTopShare: 0.2,
  design: "Earned distribution, sqrt governance weighting with caps, transparent concentration monitor. No sale, no insider allocation promises.",
} as const;

export type VestingSchedule = {
  beneficiary: string;
  totalCredits: number;
  startMs: number;
  cliffMs: number;
  durationMs: number;
  purpose: string; // e.g. "team contributor grant (design only)"
};

/** Linear vesting after cliff. Design only — creates no entitlement or return. */
export function vestedAmount(schedule: VestingSchedule, nowMs: number): number {
  if (nowMs < schedule.startMs + schedule.cliffMs) return 0;
  const elapsed = nowMs - schedule.startMs;
  if (elapsed >= schedule.durationMs) return schedule.totalCredits;
  return Math.floor((schedule.totalCredits * elapsed) / schedule.durationMs);
}

export function validateVesting(schedule: VestingSchedule): string[] {
  const errors: string[] = [];
  if (schedule.totalCredits <= 0) errors.push("total must be positive");
  if (schedule.cliffMs < 0 || schedule.durationMs <= 0) errors.push("cliff/duration invalid");
  if (schedule.cliffMs > schedule.durationMs) errors.push("cliff cannot exceed duration");
  if (!schedule.purpose.trim()) errors.push("purpose required: vesting is transparent or it does not exist");
  return errors;
}

/* ------------------------------------------------------------------ */
/* Identity: PGP/passkeys, ZK credentials, personhood, passport        */
/* ------------------------------------------------------------------ */

export type PersonhoodTier = "unverified" | "basic" | "verified" | "trusted";

export type Credential = {
  kind: "age-over-18" | "member" | "karma-band" | "course-complete" | "personhood";
  // Selective disclosure: predicate result only, never the raw attribute.
  predicate: string;
  satisfied: boolean;
  issuer: string;
  expiresAtMs: number;
};

export function verifyCredential(cred: Credential, nowMs: number): { ok: boolean; disclosure: string } {
  if (cred.expiresAtMs <= nowMs) return { ok: false, disclosure: "credential expired" };
  return {
    ok: cred.satisfied,
    disclosure: `Proved "${cred.predicate}" without revealing the underlying data (selective disclosure, not a ZK circuit yet — real ZK is phase-gated).`,
  };
}

export function reputationBand(score: number): "new" | "growing" | "established" | "pillar" {
  if (score >= 1000) return "pillar";
  if (score >= 400) return "established";
  if (score >= 100) return "growing";
  return "new";
}

export const IDENTITY_DESIGN = {
  factors: ["PGP identity", "passkeys", "social recovery 2-of-3"],
  credentials: "selective-disclosure predicates today; real ZK circuits phase-gated behind audit",
  personhood: "tiered, no government ID required for basic participation",
  passport: "portable reputation bands, user-controlled sharing, export/delete",
} as const;

/* ------------------------------------------------------------------ */
/* Agent economy: escrow, receipts, reputation, disputes, treasury     */
/* ------------------------------------------------------------------ */

export type Escrow = {
  id: string;
  buyerAgent: string;
  sellerAgent: string;
  amountCredits: number;
  status: "held" | "released" | "disputed" | "refunded";
  createdAtMs: number;
};

export function createEscrow(id: string, buyerAgent: string, sellerAgent: string, amountCredits: number, nowMs: number): Escrow {
  if (amountCredits <= 0) throw new Error("escrow amount must be positive");
  if (buyerAgent === sellerAgent) throw new Error("buyer and seller must differ");
  return { id, buyerAgent, sellerAgent, amountCredits, status: "held", createdAtMs: nowMs };
}

export function transitionEscrow(escrow: Escrow, action: "release" | "dispute" | "refund"): Escrow {
  const allowed: Record<Escrow["status"], string[]> = {
    held: ["release", "dispute"],
    disputed: ["release", "refund"],
    released: [],
    refunded: [],
  };
  if (!allowed[escrow.status].includes(action))
    throw new Error(`cannot ${action} an escrow in status ${escrow.status}`);
  const status = action === "release" ? "released" : action === "dispute" ? "disputed" : "refunded";
  return { ...escrow, status };
}

/** Deterministic FNV-1a hash for receipt chaining (integrity demo, not crypto). */
export function receiptHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export type AgentReceipt = { agentId: string; action: string; amountCredits: number; prevHash: string; hash: string };

export function appendReceipt(chain: AgentReceipt[], agentId: string, action: string, amountCredits: number): AgentReceipt[] {
  const prevHash = chain.length ? chain[chain.length - 1].hash : "genesis";
  const hash = receiptHash(`${prevHash}|${agentId}|${action}|${amountCredits}`);
  return [...chain, { agentId, action, amountCredits, prevHash, hash }];
}

export function verifyReceiptChain(chain: AgentReceipt[]): boolean {
  let prev = "genesis";
  for (const r of chain) {
    if (r.prevHash !== prev) return false;
    if (r.hash !== receiptHash(`${r.prevHash}|${r.agentId}|${r.action}|${r.amountCredits}`)) return false;
    prev = r.hash;
  }
  return true;
}

export function updateAgentReputation(score: number, outcome: "completed" | "disputed" | "refunded"): number {
  const delta = outcome === "completed" ? 10 : outcome === "disputed" ? -15 : -5;
  return Math.max(0, Math.min(1000, score + delta));
}

export type TreasuryPolicy = { autoApproveUpToCredits: number; humanApprovalAboveCredits: number };

export function treasuryDecision(
  policy: TreasuryPolicy,
  amountCredits: number,
): { decision: "auto" | "human-approval"; reason: string } {
  if (amountCredits <= policy.autoApproveUpToCredits)
    return { decision: "auto", reason: "routine treasury action within configured cap (simulated)" };
  return { decision: "human-approval", reason: "above cap: critical action requires Skyler/human approval" };
}

/* ------------------------------------------------------------------ */
/* Collectibles: verifiable supply, provenance, earned drops           */
/* ------------------------------------------------------------------ */

export type CollectibleEdition = {
  id: string;
  name: string;
  maxSupply: number;
  mintedSimulated: number;
  provenance: string[]; // hash-chained event descriptions
};

export function validateEdition(edition: CollectibleEdition): string[] {
  const errors: string[] = [];
  if (edition.maxSupply <= 0) errors.push("max supply must be positive and published");
  if (edition.mintedSimulated > edition.maxSupply) errors.push("minted exceeds published max supply");
  return errors;
}

export type DropOdds = { tier: string; probability: number }[];

/** Earned-only drops with published odds. No loot boxes, no purchase. */
export function validateDropOdds(odds: DropOdds, earnedOnly: boolean, purchasable: boolean): string[] {
  const errors: string[] = [];
  const total = odds.reduce((a, o) => a + o.probability, 0);
  if (Math.abs(total - 1) > 1e-9) errors.push(`drop odds must sum to 1, got ${total}`);
  if (!earnedOnly) errors.push("drops must be earned through skill/contribution");
  if (purchasable) errors.push("purchasable randomized drops are loot boxes: not built");
  return errors;
}

/* ------------------------------------------------------------------ */
/* Governance: anti-whale weighting, simulator, timelocks              */
/* ------------------------------------------------------------------ */

/** Sqrt weighting with a hard cap so whales cannot dominate. */
export function governanceWeight(balance: number, totalBalance: number): number {
  if (balance <= 0 || totalBalance <= 0) return 0;
  const sqrtShare = Math.sqrt(balance) / Math.sqrt(totalBalance);
  return Math.min(sqrtShare, ANTI_WHALE.maxGovernanceWeightShare);
}

export type ProposalSim = { yesWeight: number; noWeight: number; quorum: number };

export function simulateProposal(votes: { balance: number; yes: boolean }[], quorum: number): ProposalSim & { passes: boolean } {
  const total = votes.reduce((a, v) => a + v.balance, 0);
  let yesWeight = 0;
  let noWeight = 0;
  for (const v of votes) {
    const w = governanceWeight(v.balance, total);
    if (v.yes) yesWeight += w;
    else noWeight += w;
  }
  return { yesWeight, noWeight, quorum, passes: yesWeight > noWeight && yesWeight + noWeight >= quorum };
}

export function timelockReady(approvedAtMs: number, timelockMs: number, nowMs: number): boolean {
  return nowMs >= approvedAtMs + timelockMs;
}

/* ------------------------------------------------------------------ */
/* Safety gates + developer scopes                                     */
/* ------------------------------------------------------------------ */

export const SAFETY_GATES = [
  "independent smart-contract audit",
  "security review / penetration test",
  "custody decision documented (self-custody default)",
  "legal counsel: token/securities, charity, tax reporting, consumer protection",
  "accounting verified for any real-money flow",
  "incident response + rollback rehearsed",
  "Skyler explicit written approval for mainnet",
] as const;

export function mainnetGateCheck(passedGates: string[], skylerExplicitApproval: boolean): { ok: boolean; missing: string[] } {
  const missing = SAFETY_GATES.filter((g) => !passedGates.includes(g));
  if (!skylerExplicitApproval && !missing.includes("Skyler explicit written approval for mainnet"))
    missing.push("Skyler explicit written approval for mainnet");
  return { ok: missing.length === 0, missing: [...missing] };
}

export const DEVELOPER_SCOPES = [
  "read:public-metrics",
  "read:rarity",
  "shop:list",
  "school:enroll",
  "agents:hire-simulated",
  "charity:read-ledger",
] as const;

/** Custody/mainnet/mint/payout scopes do not exist — requesting one fails. */
export function validateScopeRequest(scope: string): { ok: boolean; reason: string } {
  if ((DEVELOPER_SCOPES as readonly string[]).includes(scope)) return { ok: true, reason: "safe scope (testnet/simulated)" };
  return { ok: false, reason: `scope "${scope}" does not exist; custody/mainnet/mint/payout scopes are never issued` };
}

export const BLOCKCHAIN_STATUS = {
  chain: "Ethereum Sepolia testnet (SKY444T) + simulated credits",
  mainnet: "gated: audits + legal + Skyler explicit approval",
  custody: "undecided, gated; self-custody design default",
  tokenUtility: "fee sinks, courses, agent services, creator tools, charity matching",
  promises: "no price, no returns, no pumping — utility demand only",
} as const;
