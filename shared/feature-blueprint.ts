/**
 * Feature-rich blueprint: each module a complete product (real
 * workflow, backend, permissions, notifications, mobile, measurable
 * quality). Docs: FEATURE_BLUEPRINT.md. Simulated/testnet only;
 * payments/commissions/payouts disabled until verified; Web3
 * experimental — a simulated balance is never implied to be real.
 */

export type TrustLabel = "live" | "beta" | "simulation" | "unavailable";

export function trustLabel(input: { deployed: boolean; operational: boolean; simulated: boolean; beta?: boolean }): { label: TrustLabel; explanation: string } {
  if (input.simulated) return { label: "simulation", explanation: "Simulated/testnet only — no real money or assets." };
  if (!input.deployed) return { label: "unavailable", explanation: "Not deployed yet." };
  if (input.beta || !input.operational) return { label: "beta", explanation: "Deployed for testing; reliability still being proven." };
  return { label: "live", explanation: "Deployed and operational with monitoring." };
}

export const BLUEPRINT_MODULES = [
  "SkyChat", "SkyCommunity", "HOPE AI", "SkySchool", "Language Exchange",
  "SkyLive", "SkyGaming", "SkyMarket", "Digital Assets/Web3 (experimental)",
  "Creator Studio", "HOPE Impact", "Operator Console",
] as const;

export const ENGINEERING_WAVES = [
  { wave: 1, name: "Foundation + identity", modules: ["Identity", "Operator Console", "shared services"] },
  { wave: 2, name: "Communication", modules: ["SkyChat", "SkyCommunity", "notifications"] },
  { wave: 3, name: "Intelligence + learning", modules: ["HOPE AI", "SkySchool", "Language Exchange"] },
  { wave: 4, name: "Live + commerce", modules: ["SkyLive", "SkyMarket", "Creator Studio"] },
  { wave: 5, name: "Play + impact", modules: ["SkyGaming", "HOPE Impact"] },
  { wave: 6, name: "Scale + mobile", modules: ["performance", "low-power", "federation", "jobs/Redis"] },
  { wave: 7, name: "Commercial readiness (gated)", modules: ["legal gates", "audits", "launch review"] },
] as const;

export const FIRST_10_PRIORITIES = [
  "Shared identity/permissions + sessions/devices/MFA",
  "SkyChat realtime foundation (presence/typing/receipts/blocking)",
  "Operator Console queues + audit + feature switches",
  "Notifications with quiet hours",
  "HOPE integration with memory consent + usage/cost visibility",
  "Onboarding first-60-seconds",
  "Social profiles/feed/conversations",
  "Shop checkout + orders/refunds state machine (simulated)",
  "SkySchool paths + certificates",
  "Shared testing: unit/integration/e2e on Wave 1 journeys",
] as const;

/* SkyCommunity polls */
export class Poll {
  private votes = new Map<string, number>();
  constructor(readonly question: string, readonly options: string[], readonly closesAt: number) {
    if (options.length < 2) throw new Error("Poll needs at least 2 options.");
  }
  vote(userId: string, optionIndex: number, now: number): void {
    if (now > this.closesAt) throw new Error("Poll closed.");
    if (optionIndex < 0 || optionIndex >= this.options.length) throw new Error("Invalid option.");
    this.votes.set(userId, optionIndex); // one person, one vote; changing is allowed until close
  }
  results() {
    const counts = this.options.map(() => 0);
    for (const idx of this.votes.values()) counts[idx]! += 1;
    const total = this.votes.size;
    return this.options.map((option, i) => ({ option, votes: counts[i]!, pct: total ? Math.round((counts[i]! / total) * 100) : 0 }));
  }
}

/* HOPE usage / cost / evals / safety */
export function hopeUsage(input: { requests: number; tokens: number; costCredits: number; budgetCredits: number }) {
  const pct = input.budgetCredits > 0 ? Math.round(Math.min(1, input.costCredits / input.budgetCredits) * 100) : 100;
  return {
    ...input,
    budgetUsedPct: pct,
    warning: pct >= 90 ? "Near HOPE budget — consider on-device routing for low-sensitivity tasks." : null,
    note: "Usage and cost are always visible to the user; no surprise metering.",
  };
}

export function hopeEval(input: { cases: number; passed: number; hallucinationsFlagged: number }) {
  return {
    passRatePct: input.cases > 0 ? Math.round((input.passed / input.cases) * 100) : 0,
    hallucinationsFlagged: input.hallucinationsFlagged,
    safeguard: "Research answers cite sources; tool integrations require human approval; uncertain answers say so.",
  };
}

/* Language flashcards (spaced repetition) */
export type Flashcard = { id: string; front: string; back: string; intervalDays: number; ease: number; dueAt: number };

export function reviewFlashcard(card: Flashcard, grade: 0 | 1 | 2 | 3, now: number): Flashcard {
  // Simplified SM-2: grade 0 = forgot, 3 = easy.
  const ease = Math.max(1.3, Math.min(2.8, card.ease + (grade - 1.5) * 0.1));
  const intervalDays = grade === 0 ? 0 : Math.max(1, Math.round((card.intervalDays || 1) * ease * (grade === 1 ? 0.6 : 1)));
  return { ...card, ease: Math.round(ease * 100) / 100, intervalDays, dueAt: now + intervalDays * 86400000 };
}

export function dueFlashcards(cards: Flashcard[], now: number): Flashcard[] {
  return cards.filter((c) => c.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

/* SkyLive stream health */
export function streamHealth(input: { bitrateKbps: number; droppedFramesPct: number; viewers: number; chatMessagesPerMin: number }) {
  const score = Math.max(0, Math.min(100, Math.round(100 - input.droppedFramesPct * 4 - (input.bitrateKbps < 1500 ? 20 : 0))));
  return {
    score,
    grade: score >= 85 ? "excellent" : score >= 65 ? "good" : score >= 40 ? "degraded" : "poor",
    viewers: Math.max(0, input.viewers),
    chatVelocity: input.chatMessagesPerMin,
    advice: input.droppedFramesPct > 5 ? "Lower bitrate or check uplink." : "Healthy stream.",
  };
}

/* SkyGaming anti-cheat / fair play */
export function fairPlayCheck(input: { movesPerSecond: number; engineCorrelationPct: number; accountAgeDays: number; reports: number }) {
  const flags: string[] = [];
  if (input.movesPerSecond > 5) flags.push("inhuman move speed");
  if (input.engineCorrelationPct > 95) flags.push("engine-like move correlation");
  if (input.reports >= 5) flags.push("multiple player reports");
  return {
    flags,
    action: flags.length >= 2 ? "human review" : flags.length === 1 ? "watch" : "clear",
    note: "Anti-cheat flags go to human review; no automated bans from heuristics alone.",
  };
}

/* SkyMarket comparison + order state machine */
export function compareItems(items: Array<{ sku: string; title: string; priceCredits: number; rating01: number; charityShare: number }>) {
  return [...items]
    .map((i) => ({ ...i, valueScore: Math.round((i.rating01 * 100 + i.charityShare * 20 - Math.min(50, i.priceCredits / 20)) * 10) / 10 }))
    .sort((a, b) => b.valueScore - a.valueScore);
}

export type OrderStatus = "placed" | "paid-simulated" | "fulfilled" | "cancelled" | "refund-requested" | "refunded" | "disputed";
const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ["paid-simulated", "cancelled"],
  "paid-simulated": ["fulfilled", "refund-requested", "disputed"],
  fulfilled: ["refund-requested", "disputed"],
  cancelled: [],
  "refund-requested": ["refunded", "disputed"],
  refunded: [],
  disputed: ["refunded", "fulfilled"],
};

export function orderTransition(from: OrderStatus, to: OrderStatus): { allowed: boolean; reason: string } {
  const allowed = ORDER_TRANSITIONS[from].includes(to);
  return {
    allowed,
    reason: allowed ? "valid transition" : `cannot move ${from} -> ${to}`,
  };
}

/* Digital Assets/Web3 experimental guardrails */
export function web3ActionGuard(input: { action: string; network: string; amount: number }) {
  const testnet = /sepolia|testnet|simulated/i.test(input.network);
  return {
    allowed: testnet,
    requiresConfirmation: true,
    warnings: [
      "Experimental: simulated/testnet balances are not real assets.",
      ...(testnet ? [] : ["Mainnet/real-fund actions are disabled until audited + legal gate + Skyler approval."]),
      "Verify the address; blockchain transfers are irreversible where real.",
    ],
    feeExplanation: "Fees (gas) pay network validators; on testnet they are valueless test tokens.",
  };
}

/* Creator copyright workflow */
export function copyrightWorkflow(input: { claimType: "takedown" | "counter-notice" | "license"; hasEvidence: boolean }) {
  return {
    claimType: input.claimType,
    status: input.hasEvidence ? "in-review" : "needs-evidence",
    slaHours: 72,
    note: "Human review with appeal path; repeat infringers lose creator privileges after due process.",
  };
}

/* HOPE Impact receipts */
export function impactReceipt(input: { orgId: string; orgVerified: boolean; amountCredits: number; milestone: string }) {
  return {
    orgId: input.orgId,
    verified: input.orgVerified,
    amountCredits: Math.max(0, input.amountCredits),
    milestone: input.milestone,
    fraudReview: input.orgVerified ? "verified org; standard audit" : "unverified org — held for fraud review",
    disclaimer: "Modeled impact in simulated credits; not a tax-deductible receipt.",
  };
}

/* Operator roles */
export const OPERATOR_ROLES = {
  viewer: ["read:dashboards", "read:audit"],
  moderator: ["read:dashboards", "moderation:act", "appeals:decide"],
  operator: ["read:dashboards", "moderation:act", "appeals:decide", "flags:toggle", "incidents:manage"],
  admin: ["read:dashboards", "moderation:act", "appeals:decide", "flags:toggle", "incidents:manage", "roles:assign"],
} as const;

export function operatorCan(role: keyof typeof OPERATOR_ROLES, permission: string): boolean {
  return (OPERATOR_ROLES[role] as readonly string[]).includes(permission);
}
