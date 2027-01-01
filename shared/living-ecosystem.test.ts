import { describe, expect, it } from "vitest";
import { createEcosystemAgents, evaluateAutonomy } from "./agent-runtime";
import {
  AGENT_PERSONAS,
  EcosystemEconomy,
  ensureDisclosure,
  nextCadenceDelayMs,
  nextTopic,
  postSimilarity,
  reviewAgentPost,
  simulateEconomyDay,
} from "./living-ecosystem";

describe("tiered autonomy policy", () => {
  it("routine actions pass autonomously, critical ones block", async () => {
    const runtime = createEcosystemAgents();
    const post = await runtime.act("hope-concierge", "social.publish-post", { topic: "ecosystem-update", text: "hi" }, "routine update");
    expect(post.status).toBe("executed");
    const offScope = await runtime.act("hope-concierge", "social.publish-post", { topic: "politics", text: "hi" }, "off scope");
    expect(offScope.status).toBe("pending-approval");
    const soft = await runtime.act("trust-safety", "moderation.soft-action", { postId: "p1" }, "hide spam");
    expect(soft.status).toBe("executed");
    expect(runtime.undo(soft.id, "skyler").status).toBe("undone");
    const ban = await runtime.act("trust-safety", "moderation.apply-action", { userId: "u1", action: "ban" }, "ban");
    expect(ban.status).toBe("pending-approval");
  });

  it("transfers: small testnet autonomous, large approval, mainnet forbidden by default", async () => {
    const runtime = createEcosystemAgents();
    expect((await runtime.act("charity-auditor", "economy.transfer", { amount: 50, network: "sepolia" }, "match")).status).toBe("executed");
    expect((await runtime.act("charity-auditor", "economy.transfer", { amount: 500, network: "sepolia" }, "big")).status).toBe("pending-approval");
    expect((await runtime.act("charity-auditor", "economy.transfer", { amount: 1, network: "mainnet" }, "real")).status).toBe("refused");
    expect(evaluateAutonomy("economy.transfer", { amount: 1, network: "mainnet" }, {
      realFundsEnabled: true, maxAutonomousTransfer: 100, approvedPostTopics: [], softModerationAutonomous: true,
    }).decision).toBe("approval");
    expect(evaluateAutonomy("social.publish-post", { topic: "ecosystem-update", irreversible: true }).decision).toBe("approval");
  });
});

describe("human-sounding agent content", () => {
  const persona = AGENT_PERSONAS[0]!;

  it("cadence jitters and topics rotate without repeats", () => {
    const delays = new Set(Array.from({ length: 20 }, (_, i) => nextCadenceDelayMs(persona, 1000 + i)));
    expect(delays.size).toBeGreaterThan(10);
    for (const delay of delays) {
      expect(delay).toBeGreaterThanOrEqual(persona.cadenceMinutes * 0.5 * 60_000);
      expect(delay).toBeLessThanOrEqual(persona.cadenceMinutes * 1.5 * 60_000);
    }
    expect(nextTopic(persona, persona.topics[0]!, 7)).not.toBe(persona.topics[0]);
  });

  it("disclosure is enforced and repetition/hype are rejected", () => {
    const text = ensureDisclosure("Morning, neighbors. The school quiz leaderboard shuffled overnight and two new names cracked the top five.", persona);
    expect(text).toContain("(AI agent)");
    expect(reviewAgentPost(text, [], persona).ok).toBe(true);
    expect(reviewAgentPost(text, [text], persona).ok).toBe(false);
    expect(reviewAgentPost("Buy now, guaranteed moon pump incoming for everyone here today folks", [], persona).ok).toBe(false);
    expect(postSimilarity("the quick brown fox", "the quick brown fox")).toBe(1);
  });
});

describe("utility economy simulation", () => {
  it("accounting reconciles and balances never go negative", () => {
    const economy = simulateEconomyDay();
    const check = economy.reconcile();
    expect(check.ok).toBe(true);
    expect(check.balancesTotal + check.treasury + check.burned).toBe(check.issued);
    expect(economy.dashboard().charityPool).toBeGreaterThan(0);
    expect(economy.dashboard().volumeByKind["fee"]).toBeGreaterThan(0);
  });

  it("fees split, charity matches, and overspend throws", () => {
    const economy = new EcosystemEconomy(10_000);
    economy.reward("alice", 1_000);
    const sale = economy.marketplaceSale("alice", "bob", 200);
    expect(sale.fee).toBe(20);
    expect(economy.balance("bob")).toBe(180);
    expect(economy.charityPledge("alice", 50).matched).toBe(50);
    expect(economy.balance("charity-pool")).toBeGreaterThanOrEqual(100);
    expect(() => economy.buyCourse("alice", 999_999)).toThrow(/Insufficient/);
    expect(economy.reconcile().ok).toBe(true);
  });
});
