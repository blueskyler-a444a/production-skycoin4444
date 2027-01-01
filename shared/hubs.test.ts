import { describe, expect, it } from "vitest";
import { EcosystemHubs, HUBS, ROOMS } from "./hubs";

describe("consolidated hubs", () => {
  it("architecture: five hubs behind five rooms, shop is the front door", () => {
    const hubs = new EcosystemHubs();
    const arch = hubs.architecture();
    expect(arch.hubs.map((h) => h.id)).toEqual(["identity", "money", "agents", "trust-safety", "rewards"]);
    expect(arch.rooms.map((r) => r.id)).toEqual(["shop", "social", "sky-school", "charity", "governance"]);
    expect(arch.frontDoor).toBe("shop");
    expect(HUBS).toHaveLength(5);
    expect(ROOMS).toHaveLength(5);
  });

  it("identity hub gives one ID view with reputation", () => {
    const hubs = new EcosystemHubs();
    hubs.identity.setReputation("skyler", 0.9);
    expect(hubs.identity.profile("skyler", { pgpFingerprint: "ABCD" })).toMatchObject({
      userId: "skyler", pgpFingerprint: "ABCD", passkeyId: null, reputation: 0.9,
    });
  });

  it("money hub: one balance/ledger across wallet, shop, escrow, paper", () => {
    const hubs = new EcosystemHubs();
    hubs.money.economy.reward("skyler", 5000, "starter");
    const order = hubs.shop.checkout("skyler", [{ sku: "SCH-CHESS-101", qty: 1 }]);
    expect(order.total).toBe(150);
    const view = hubs.money.balanceView("skyler");
    expect(view.walletCredits).toBe(4850);
    expect(view.paper.equity).toBe(10_000);
    expect(hubs.money.economy.reconcile().ok).toBe(true);
    expect(hubs.money.predictionMarket.priceYes()).toBeCloseTo(0.5);
  });

  it("agents hub console + escrow reputation", async () => {
    const hubs = new EcosystemHubs();
    const action = await hubs.agents.runtime.runTask("school-tutor", "explain fractions");
    expect(action?.status).toBe("executed");
    expect(hubs.agents.console().agents).toHaveLength(6);
    expect(hubs.agents.reputation("school-tutor")).toBe(0.5);
  });

  it("trust & safety hub: triage, transparent log, appeals", () => {
    const hubs = new EcosystemHubs();
    expect(hubs.trustSafety.triage("Send crypto first, guaranteed returns, verify your wallet").action).toBe("hide");
    expect(hubs.trustSafety.triage("Handmade quilt for sale").action).toBe("allow");
    hubs.trustSafety.recordModeration("hide-post-1", "spam");
    const appealId = hubs.trustSafety.appeal("hide-post-1");
    expect(hubs.trustSafety.decideAppeal(appealId, true).status).toBe("overturned");
    expect(hubs.trustSafety.verifyLog()).toBe(true);
  });

  it("rewards hub: quests, streaks, badges, leaderboard in one progression", () => {
    const hubs = new EcosystemHubs();
    hubs.rewards.streak.recordActivity("2027-01-01");
    const board = hubs.rewards.board("2027-01-01");
    expect(board.completionPct()).toBe(0);
    const progression = hubs.rewards.progression({
      metrics: { quests: 3, streak: 7 },
      contributions: [{ userId: "skyler", learning: 5, charity: 5, marketplace: 0, agentTasks: 0, social: 0, spending: 999 }],
    });
    expect(progression.badges).toContain("week-streak");
    expect(progression.leaderboard[0]!.score).toBe(30);
    expect(progression.streak).toBe(1);
  });
});
