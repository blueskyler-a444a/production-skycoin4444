import { describe, expect, it } from "vitest";
import {
  BlockList,
  JobQueue,
  ROADMAP_RECONCILIATION,
  TypingIndicators,
  activeStories,
  createStory,
  languageExchangeMatches,
  lowPowerPlan,
  operatorConsole,
  readBy,
  reconciliationSummary,
  skyLiveRoomView,
  studyGroup,
  supplierDashboard,
} from "./roadmap-reconciliation";

describe("reconciliation honesty", () => {
  it("maps external items, flags new/restricted, claims nothing deployed", () => {
    const summary = reconciliationSummary();
    expect(summary.total).toBe(ROADMAP_RECONCILIATION.length);
    expect(summary.genuinelyNew.length).toBeGreaterThanOrEqual(7);
    expect(summary.restricted).toHaveLength(1);
    for (const row of ROADMAP_RECONCILIATION) {
      expect(["planned", "implemented", "tested"]).toContain(row.status);
    }
    expect(summary.note).toContain("Nothing here is deployed");
  });
});

describe("SkyChat mechanics", () => {
  it("typing expires, receipts dedupe, blocking is mutual", () => {
    const typing = new TypingIndicators();
    typing.set("room1", "skyler", 1000);
    typing.set("room1", "hope", 1000);
    expect(typing.whoIsTyping("room1", 2000, "skyler")).toEqual(["hope"]);
    expect(typing.whoIsTyping("room1", 99999)).toEqual([]);
    expect(readBy([
      { messageId: "m1", userId: "a", readAt: 1 },
      { messageId: "m1", userId: "a", readAt: 2 },
      { messageId: "m1", userId: "b", readAt: 3 },
    ], "m1")).toEqual(["a", "b"]);
    const blocks = new BlockList();
    blocks.block("a", "b");
    expect(blocks.canInteract("a", "b")).toBe(false);
    expect(blocks.canInteract("b", "a")).toBe(false);
    blocks.unblock("a", "b");
    expect(blocks.canInteract("a", "b")).toBe(true);
    expect(blocks.report("a", "b", "spam").route).toContain("trust-safety");
  });
});

describe("stories + language exchange", () => {
  it("stories expire; exchange matches reciprocally with personhood", () => {
    const story = createStory("skyler", 0);
    expect(activeStories([story], 1000)).toHaveLength(1);
    expect(activeStories([story], 25 * 3600000)).toHaveLength(0);
    const { matches, unmatched } = languageExchangeMatches([
      { userId: "a", native: "en", learning: "es", level: "beginner", personhoodVerified: true },
      { userId: "b", native: "es", learning: "en", level: "advanced", personhoodVerified: true },
      { userId: "c", native: "en", learning: "zh", level: "beginner", personhoodVerified: false },
    ]);
    expect(matches).toHaveLength(1);
    expect(unmatched).toEqual([]);
    expect(studyGroup({ language: "es", members: ["1", "2", "3"], maxSize: 2 }).waitlist).toEqual(["3"]);
  });
});

describe("supplier + SkyLive + operator", () => {
  it("commission only on fulfilled; refunds excluded", () => {
    const dash = supplierDashboard([
      { id: "1", supplierId: "s1", grossCredits: 1000, status: "fulfilled" },
      { id: "2", supplierId: "s1", grossCredits: 500, status: "refunded" },
      { id: "3", supplierId: "other", grossCredits: 999, status: "fulfilled" },
    ], "s1", 10);
    expect(dash.grossCredits).toBe(1000);
    expect(dash.commissionCredits).toBe(100);
    expect(dash.netCredits).toBe(900);
  });
  it("SkyLive moderation and operator health", () => {
    const room = skyLiveRoomView({ id: "live1", host: "skyler", title: "Chess night", capacity: 100, viewers: 40, moderators: ["mod"], agentModerator: true });
    expect(room.joinable).toBe(true);
    expect(room.moderation).toContain("bans need human approval");
    const ops = operatorConsole({
      users: 100, openModeration: 3, openAppeals: 1,
      featureFlags: [{ flag: "skylive", enabled: true, rolloutPct: 10 }],
      components: [{ name: "api", up: true }, { name: "ws", up: false }],
      auditChainValid: true,
    });
    expect(ops.health).toContain("degraded");
    expect(ops.accountability).toContain("named human");
  });
});

describe("jobs + low-power", () => {
  it("retries with backoff then dead-letters", () => {
    const queue = new JobQueue();
    queue.enqueue("email", {}, 0, 2);
    queue.enqueue("ok", {}, 0);
    const first = queue.processDue(0, (job) => job.kind === "ok");
    expect(first.done).toHaveLength(1);
    expect(first.retried).toHaveLength(1);
    const second = queue.processDue(100000, () => false);
    expect(second.dead).toHaveLength(1);
    expect(queue.stats()).toMatchObject({ done: 1, dead: 1, queued: 0 });
  });
  it("low battery or user toggle activates; safety untouched", () => {
    expect(lowPowerPlan({ batteryPct: 15, userEnabled: false }).active).toBe(true);
    expect(lowPowerPlan({ batteryPct: 90, userEnabled: false }).active).toBe(false);
    expect(lowPowerPlan({ batteryPct: 15, userEnabled: false }).note).toContain("never disables safety");
  });
});
