import { describe, expect, it } from "vitest";
import {
  AgentEscrow,
  botScore,
  contentId,
  daoTally,
  HopeMemory,
  issueCredential,
  PaperPredictionMarket,
  PersonhoodRegistry,
  presentCredential,
  routeInference,
  scamScore,
  TransparencyLog,
  verifyContent,
  verifyPresentation,
} from "./frontier";

describe("selective-disclosure credentials", () => {
  it("discloses only chosen claims and blocks replay via nullifier", () => {
    const { credential, salts } = issueCredential("skycoin4444", "issuer-secret", {
      name: "Skyler", over18: "yes", city: "Fayetteville",
    });
    const presentation = presentCredential(credential, { name: "Skyler", over18: "yes", city: "Fayetteville" }, salts, ["over18"], "holder-secret", "marketplace-seller");
    expect(Object.keys(presentation.disclosed)).toEqual(["over18"]);
    const used = new Set<string>();
    expect(verifyPresentation(presentation, "issuer-secret", used).ok).toBe(true);
    expect(verifyPresentation(presentation, "issuer-secret", used).ok).toBe(false); // replay
    expect(verifyPresentation(presentation, "wrong-secret", new Set()).ok).toBe(false);
    const tampered = structuredClone(presentation);
    tampered.disclosed.over18!.value = "no";
    expect(verifyPresentation(tampered, "issuer-secret", new Set()).ok).toBe(false);
  });
});

describe("agents hiring agents with escrow", () => {
  it("escrow, delivery, release, dispute split, and reputation", () => {
    const escrow = new AgentEscrow();
    escrow.fund("hope-concierge", 500);
    const job = escrow.hire("hope-concierge", "school-tutor", 100);
    expect(escrow.balance("hope-concierge")).toBe(400);
    escrow.deliver(job.id, "quiz draft");
    escrow.release(job.id);
    expect(escrow.balance("school-tutor")).toBe(100);
    expect(escrow.reputation("school-tutor")).toBe(1);

    const job2 = escrow.hire("hope-concierge", "school-tutor", 100);
    escrow.deliver(job2.id, "half done");
    escrow.dispute(job2.id);
    escrow.resolveDispute(job2.id, 40);
    expect(escrow.balance("school-tutor")).toBe(140);
    expect(escrow.balance("hope-concierge")).toBe(360);
    expect(escrow.reputation("school-tutor")).toBeCloseTo(1 / 2);
    expect(() => escrow.hire("hope-concierge", "hope-concierge", 1)).toThrow(/itself/);
    expect(() => escrow.hire("hope-concierge", "school-tutor", 999_999)).toThrow(/Insufficient/);
  });
});

describe("proof of personhood", () => {
  it("one credential per holder, challenges single-use", () => {
    const registry = new PersonhoodRegistry();
    const challenge = registry.issueChallenge();
    const match = challenge.prompt.match(/(\d+) \+ (\d+)/)!;
    const answer = String(Number(match[1]) + Number(match[2]));
    expect(registry.claim(challenge.id, "999", "holder-1").ok).toBe(false);
    const challenge2 = registry.issueChallenge();
    const match2 = challenge2.prompt.match(/(\d+) \+ (\d+)/)!;
    expect(registry.claim(challenge2.id, String(Number(match2[1]) + Number(match2[2])), "holder-1").ok).toBe(true);
    const challenge3 = registry.issueChallenge();
    const match3 = challenge3.prompt.match(/(\d+) \+ (\d+)/)!;
    expect(registry.claim(challenge3.id, String(Number(match3[1]) + Number(match3[2])), "holder-1").ok).toBe(false);
  });
});

describe("frontier primitives", () => {
  it("prediction market prices move with flow", () => {
    const market = new PaperPredictionMarket();
    expect(market.priceYes()).toBeCloseTo(0.5);
    market.buy("yes", 500);
    expect(market.priceYes()).toBeGreaterThan(0.5);
  });

  it("DAO tally caps whales and dedupes voters", () => {
    const tally = daoTally([
      { voter: "whale", balance: 10_000_000, support: true },
      { voter: "whale", balance: 10_000_000, support: true },
      ...Array.from({ length: 15 }, (_, i) => ({ voter: `member-${i}`, balance: 100, support: false })),
    ]);
    expect(tally.forWeight).toBe(100); // capped
    expect(tally.againstWeight).toBe(150);
    expect(tally.passed).toBe(false);
  });

  it("content addressing and transparency log tamper-evidence", () => {
    const id = contentId("charity receipt #1");
    expect(verifyContent("charity receipt #1", id)).toBe(true);
    expect(verifyContent("charity receipt #2", id)).toBe(false);
    const log = new TransparencyLog();
    log.append("pledge 50");
    log.append("match 50");
    expect(log.verify()).toBe(true);
    log.entries[0]!.data = "pledge 5000";
    expect(log.verify()).toBe(false);
  });

  it("HOPE memory export/delete, routing, scam and bot heuristics", () => {
    const memory = new HopeMemory();
    const id = memory.remember("skyler", "likes chess");
    memory.remember("skyler", "lives in Fayetteville");
    expect(JSON.parse(memory.exportUser("skyler")).memories).toHaveLength(2);
    expect(memory.deleteMemory("skyler", id)).toBe(true);
    memory.deleteAll("skyler");
    expect(memory.count("skyler")).toBe(0);

    expect(routeInference({ sensitivity: "high", estimatedTokens: 5000, offline: false })).toBe("on-device");
    expect(routeInference({ sensitivity: "low", estimatedTokens: 5000, offline: false })).toBe("cloud");
    expect(scamScore("Send crypto first, guaranteed returns, verify your wallet seed").score).toBeGreaterThan(0.6);
    expect(scamScore("Handmade quilt, porch pickup in Fayetteville").score).toBe(0);
    expect(botScore({ accountAgeDays: 0, postsPerHour: 60, duplicateRatio: 0.9, hasProfilePhoto: false }).score).toBe(1);
  });
});
