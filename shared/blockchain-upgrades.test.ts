import { describe, expect, it } from "vitest";
import {
  addAddressBookEntry,
  appendReceipt,
  applyUtilityTx,
  authorizeSessionSpend,
  buildTxPreview,
  concentration,
  createEscrow,
  EMPTY_LEDGER,
  governanceWeight,
  isLookalike,
  mainnetGateCheck,
  quoteGas,
  reconcileSupply,
  SAFETY_GATES,
  SEPOLIA_CHAIN_ID,
  simulateProposal,
  transitionEscrow,
  validateChainConfig,
  validateDropOdds,
  validateIssuance,
  validateRecoveryPlan,
  validateScopeRequest,
  validateSessionKey,
  verifyReceiptChain,
  vestedAmount,
  DEFAULT_ISSUANCE_POLICY,
} from "./blockchain-upgrades";

const NOW = 1_800_000_000_000;

describe("chain guardrails", () => {
  it("accepts Sepolia simulation only", () => {
    expect(
      validateChainConfig({
        chainId: SEPOLIA_CHAIN_ID,
        simulatedCredits: true,
        realMoneyEnabled: false,
        paymentsEnabled: false,
        custodyEnabled: false,
        mintingEnabled: false,
        mainnetEnabled: false,
      }),
    ).toEqual([]);
  });
  it("rejects mainnet and money flags", () => {
    const errors = validateChainConfig({
      chainId: 1,
      simulatedCredits: false,
      realMoneyEnabled: true,
      paymentsEnabled: true,
      custodyEnabled: true,
      mintingEnabled: true,
      mainnetEnabled: true,
    });
    expect(errors.length).toBeGreaterThanOrEqual(6);
  });
});

describe("wallet, gas, session keys", () => {
  it("validates 2-of-3 social recovery", () => {
    expect(
      validateRecoveryPlan({ method: "social-recovery", guardians: ["a", "b", "c"], threshold: 2, seedPhraseRequired: false }),
    ).toEqual([]);
    expect(
      validateRecoveryPlan({ method: "social-recovery", guardians: ["a"], threshold: 1, seedPhraseRequired: true }).length,
    ).toBeGreaterThan(0);
  });
  it("sponsors small onboarding fees in credits", () => {
    const q = quoteGas("onboarding", 21000);
    expect(q.sponsored).toBe(true);
    expect(q.userPaysCredits).toBe(0);
    expect(quoteGas("shop-fee", 21000).userPaysCredits).toBeGreaterThan(0);
  });
  it("session keys are scoped, capped, expiring; forbidden scopes never exist", () => {
    const key = {
      id: "k1",
      agentId: "hope",
      scopes: ["shop:spend"],
      perTxCapCredits: 50,
      dailyCapCredits: 100,
      spentTodayCredits: 0,
      expiresAtMs: NOW + 1000,
      revoked: false,
    };
    expect(authorizeSessionSpend(key, "shop:spend", 40, NOW).ok).toBe(true);
    expect(authorizeSessionSpend(key, "shop:spend", 60, NOW).ok).toBe(false);
    expect(authorizeSessionSpend(key, "school:enroll", 10, NOW).ok).toBe(false);
    expect(validateSessionKey({ ...key, scopes: ["custody:withdraw"] }, NOW).length).toBeGreaterThan(0);
    expect(validateSessionKey(key, NOW + 2000)).toContain("session key expired");
  });
});

describe("address book and scam warnings", () => {
  const good = "0x1234567890abcdef1234567890abcdef12345678";
  const poison = "0x1234560000000000000000000000000000005678";
  it("detects lookalike poisoning", () => {
    expect(isLookalike(good, poison)).toBe(true);
    expect(isLookalike(good, good)).toBe(false);
  });
  it("preview warns on unknown, lookalike and unlimited approval", () => {
    const book = addAddressBookEntry([], { label: "Treasury", address: good, addedAtMs: NOW - 10 * 86400000, verified: true });
    const preview = buildTxPreview({ to: poison, amountCredits: 10, action: "send", unlimitedApproval: true, book, nowMs: NOW });
    expect(preview.requiresHumanConfirmation).toBe(true);
    expect(preview.warnings.join(" ")).toMatch(/poisoning/);
    expect(preview.warnings.join(" ")).toMatch(/unlimited/);
    expect(preview.simulated).toBe(true);
  });
});

describe("token utility economy", () => {
  it("supply reconciles through issuance, fee sinks, charity and burn", () => {
    let ledger = applyUtilityTx(EMPTY_LEDGER, "issue-reward", 10000);
    ledger = applyUtilityTx(ledger, "shop-fee", 1000);
    ledger = applyUtilityTx(ledger, "course-spend", 500);
    ledger = applyUtilityTx(ledger, "agent-service-spend", 300);
    ledger = applyUtilityTx(ledger, "creator-tool-spend", 200);
    ledger = applyUtilityTx(ledger, "charity-give", 400);
    ledger = applyUtilityTx(ledger, "charity-match", 100);
    ledger = applyUtilityTx(ledger, "burn", 100);
    expect(reconcileSupply(ledger).ok).toBe(true);
    expect(ledger.burned).toBeGreaterThan(0);
    expect(ledger.charityPool).toBeGreaterThan(400);
    expect(ledger.treasury).toBeGreaterThan(0);
  });
  it("issuance is earned-only, reasoned and capped; no sale/returns fields", () => {
    expect(DEFAULT_ISSUANCE_POLICY.saleEnabled).toBe(false);
    expect(DEFAULT_ISSUANCE_POLICY.returnsPromised).toBe(false);
    expect(validateIssuance(DEFAULT_ISSUANCE_POLICY, 0, 100, "").ok).toBe(false);
    expect(validateIssuance(DEFAULT_ISSUANCE_POLICY, 99950, 100, "quest").ok).toBe(false);
    expect(validateIssuance(DEFAULT_ISSUANCE_POLICY, 0, 100, "quest reward").ok).toBe(true);
  });
  it("anti-whale concentration and vesting design", () => {
    const c = concentration([900, 50, 50]);
    expect(c.topHolderShare).toBeCloseTo(0.9);
    const schedule = {
      beneficiary: "contributor",
      totalCredits: 1200,
      startMs: NOW,
      cliffMs: 1000,
      durationMs: 12000,
      purpose: "contributor grant (design only)",
    };
    expect(vestedAmount(schedule, NOW + 500)).toBe(0);
    expect(vestedAmount(schedule, NOW + 6000)).toBe(600);
    expect(vestedAmount(schedule, NOW + 99999)).toBe(1200);
  });
});

describe("agent economy, collectibles, governance", () => {
  it("escrow lifecycle and receipt chain", () => {
    let escrow = createEscrow("e1", "agent-a", "agent-b", 100, NOW);
    escrow = transitionEscrow(escrow, "dispute");
    escrow = transitionEscrow(escrow, "refund");
    expect(escrow.status).toBe("refunded");
    expect(() => transitionEscrow(escrow, "release")).toThrow();
    let chain = appendReceipt([], "agent-a", "hire", 100);
    chain = appendReceipt(chain, "agent-b", "deliver", 0);
    expect(verifyReceiptChain(chain)).toBe(true);
  });
  it("earned drops only, published odds, no loot boxes", () => {
    const odds = [
      { tier: "common", probability: 0.9 },
      { tier: "rare", probability: 0.1 },
    ];
    expect(validateDropOdds(odds, true, false)).toEqual([]);
    expect(validateDropOdds(odds, true, true).length).toBeGreaterThan(0);
    expect(validateDropOdds([{ tier: "x", probability: 0.5 }], true, false).length).toBeGreaterThan(0);
  });
  it("governance weight is sqrt-capped against whales", () => {
    expect(governanceWeight(1000000, 1000000)).toBeLessThanOrEqual(0.05);
    const sim = simulateProposal(
      [
        { balance: 100000, yes: true },
        ...Array.from({ length: 20 }, () => ({ balance: 100, yes: false })),
      ],
      0.01,
    );
    expect(sim.noWeight).toBeGreaterThan(0);
  });
});

describe("gates and developer scopes", () => {
  it("mainnet requires every gate plus explicit approval", () => {
    expect(mainnetGateCheck([], false).ok).toBe(false);
    expect(mainnetGateCheck([...SAFETY_GATES], true).ok).toBe(true);
    expect(mainnetGateCheck([...SAFETY_GATES], false).ok).toBe(false);
  });
  it("custody/mainnet scopes do not exist", () => {
    expect(validateScopeRequest("read:rarity").ok).toBe(true);
    expect(validateScopeRequest("custody:withdraw").ok).toBe(false);
    expect(validateScopeRequest("mainnet:transfer").ok).toBe(false);
  });
});
