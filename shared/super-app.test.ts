import { describe, expect, it } from "vitest";
import {
  SUPER_APP_AREAS,
  adaptiveNextLesson,
  agentsConsoleView,
  antiWhaleWeights,
  appealSla,
  approvalQueue,
  calibrationScore,
  challengeProgress,
  charityJourney,
  charityRoundUp,
  courseCertificate,
  economyHealth,
  evaluateSocialRecovery,
  festivalProgress,
  hopeMayRemember,
  hopeNextActions,
  karmaForItem,
  listingRisk,
  overviewHome,
  passkeyChecklist,
  personalizedShelves,
  plainLanguageProposal,
  portabilityManifest,
  progression,
  proposalSimulator,
  rankSocialFeed,
  relayQueue,
  reputationBand,
  reputationRace,
  safetyScore,
  savingsGoal,
  sellerTrust,
  skillTreeState,
  strategyLeague,
  utilityDropChoices,
} from "./super-app";
import { UNIFIED_CATALOG } from "./unified-shop";

describe("super-app registry", () => {
  it("covers exactly the 17 approved areas", () => {
    expect(SUPER_APP_AREAS).toHaveLength(17);
    expect(new Set(SUPER_APP_AREAS.map((a) => a.id)).size).toBe(17);
  });
});

describe("1 overview", () => {
  it("prioritizes quests, labels agents, caps ticker", () => {
    const home = overviewHome({
      name: "Skyler", streak: 4, graceDays: 1, questsDone: 1, questsTotal: 3,
      karma: 120, balanceCredits: 444, coopPct: 80, festivalName: "Ignition",
      agentEvents: Array.from({ length: 8 }, (_, i) => ({ agent: "Curator", text: `event ${i}`, at: i })),
    });
    expect(home.nextAction.destination).toBe("daily-play");
    expect(home.ticker).toHaveLength(5);
    expect(home.ticker[0]!.label).toContain("(AI agent)");
    expect(home.cards.find((c) => c.id === "streak")!.note).toContain("grace");
  });
});

describe("2 shop shelves", () => {
  it("karma rewards learning/charity over spending; quest deals capped", () => {
    const course = UNIFIED_CATALOG.find((i) => i.category === "course")!;
    const collectible = UNIFIED_CATALOG.find((i) => i.category === "collectible")!;
    expect(karmaForItem(course)).toBeGreaterThan(karmaForItem(collectible));
    const shelves = personalizedShelves({ interests: ["chess"], questKindsDone: ["learning", "charity"] });
    const all = shelves.flatMap((s) => s.items);
    for (const item of all) {
      expect(item.questDealCredits).toBeLessThanOrEqual(25);
      expect(item.priceCredits - item.questDealCredits).toBeGreaterThanOrEqual(1);
    }
    expect(shelves[0]!.items[0]!.tags).toContain("chess");
  });
});

describe("3 HOPE", () => {
  it("memory is opt-in per scope; approvals outrank quests", () => {
    const none = { remember: false, shareAcrossAreas: true, proactiveBriefs: true };
    expect(hopeMayRemember(none, "session")).toBe(false);
    const sessionOnly = { remember: true, shareAcrossAreas: false, proactiveBriefs: false };
    expect(hopeMayRemember(sessionOnly, "session")).toBe(true);
    expect(hopeMayRemember(sessionOnly, "cross-area")).toBe(false);
    const actions = hopeNextActions({ questsLeft: 2, approvalsWaiting: 1, lessonReady: true, coopPct: 90, streakAtRisk: false });
    expect(actions[0]!.destination).toBe("agents");
  });
});

describe("4 identity", () => {
  it("2-of-3 recovery needs approvals, timelock, no veto", () => {
    const base = { guardians: ["a", "b", "c"], requestedAt: 0, ownerVetoed: false };
    expect(evaluateSocialRecovery({ ...base, approvals: ["a"], now: 10 ** 12 }).status).toBe("pending");
    expect(evaluateSocialRecovery({ ...base, approvals: ["a", "b"], now: 1000 }).status).toBe("pending");
    expect(evaluateSocialRecovery({ ...base, approvals: ["a", "b", "a"], now: 49 * 3600000 }).status).toBe("ready");
    expect(evaluateSocialRecovery({ ...base, approvals: ["a", "b"], now: 49 * 3600000, ownerVetoed: true }).status).toBe("vetoed");
    expect(evaluateSocialRecovery({ ...base, guardians: ["a", "b"], approvals: ["a", "b"], now: 49 * 3600000 }).status).toBe("invalid");
  });
  it("bands and checklist", () => {
    expect(reputationBand(0.95).band).toBe("pillar");
    expect(reputationBand(0.1).band).toBe("new");
    expect(passkeyChecklist({ hasPasskey: true, hasBackupPasskey: false, guardians: 3, personhood: true }).pct).toBe(75);
  });
});

describe("5 money", () => {
  it("goals and capped opt-in round-ups", () => {
    expect(savingsGoal({ saved: 250, target: 1000, weeklyContribution: 100 })).toMatchObject({ pct: 25, weeksLeft: 8 });
    expect(charityRoundUp({ amount: 10.2, optedIn: false }).roundUp).toBe(0);
    expect(charityRoundUp({ amount: 10.2, optedIn: true }).roundUp).toBe(0.8);
    expect(charityRoundUp({ amount: 10.2, optedIn: true, alreadyRoundedToday: 4.9, dailyCap: 5 }).roundUp).toBe(0.1);
    expect(charityRoundUp({ amount: 10, optedIn: true }).roundUp).toBe(0);
  });
});

describe("6 paper trading", () => {
  it("league punishes drawdown; calibration is Brier", () => {
    const league = strategyLeague([
      { userId: "steady", strategy: "sma", returnPct: 10, maxDrawdownPct: 4, trades: 25 },
      { userId: "gambler", strategy: "momentum", returnPct: 14, maxDrawdownPct: 30, trades: 25 },
    ]);
    expect(league[0]!.userId).toBe("steady");
    expect(calibrationScore([{ probability: 1, happened: true }, { probability: 0, happened: false }]).brier).toBe(0);
    expect(calibrationScore([{ probability: 0.5, happened: true }]).brier).toBe(0.25);
  });
});

describe("7 agents console", () => {
  it("status lights, headline, critical approvals first", () => {
    const view = agentsConsoleView([
      { id: "a", name: "Curator", status: "waiting-approval", tasksToday: 3, approvalsWaiting: 2 },
      { id: "b", name: "Tutor", status: "working", tasksToday: 5, approvalsWaiting: 0 },
    ]);
    expect(view.approvalsWaiting).toBe(2);
    expect(view.roster[0]!.light).toBe("amber");
    const queue = approvalQueue([
      { id: "old-routine", requestedAt: 0, risk: "routine" as const },
      { id: "new-critical", requestedAt: 60000, risk: "critical" as const },
    ], 120000);
    expect(queue[0]!.id).toBe("new-critical");
    expect(queue[0]!.waitingMinutes).toBe(1);
  });
});

describe("8 agent economy", () => {
  it("quality beats volume and earnings do not buy rank", () => {
    const race = reputationRace([
      { agentId: "rich-sloppy", completed: 10, disputed: 10, refunded: 0, earnedCredits: 99999 },
      { agentId: "steady", completed: 9, disputed: 1, refunded: 0, earnedCredits: 100 },
    ]);
    expect(race[0]!.agentId).toBe("steady");
  });
});

describe("9 living economy", () => {
  it("health meter reconciles supply", () => {
    const health = economyHealth({ issued: 1000, circulating: 600, treasury: 300, charity: 80, burned: 100, activeUsers: 50, coopPct: 90 });
    expect(health.reconciles).toBe(true);
    expect(health.score).toBeGreaterThan(50);
    expect(economyHealth({ issued: 1000, circulating: 1, treasury: 1, charity: 0, burned: 1, activeUsers: 0, coopPct: 0 }).reconciles).toBe(false);
  });
});

describe("10 social", () => {
  it("faces-first, agents labeled and capped per author", () => {
    const now = 10 * 3600000;
    const feed = rankSocialFeed([
      { id: "1", author: "bot", authorIsAgent: true, hasPhoto: false, helpfulVotes: 50, createdAt: now },
      { id: "2", author: "bot", authorIsAgent: true, hasPhoto: false, helpfulVotes: 49, createdAt: now },
      { id: "3", author: "bot", authorIsAgent: true, hasPhoto: false, helpfulVotes: 48, createdAt: now },
      { id: "4", author: "skyler", authorIsAgent: false, hasPhoto: true, helpfulVotes: 10, createdAt: now },
    ], now);
    expect(feed.filter((p) => p.author === "bot")).toHaveLength(2);
    expect(feed.find((p) => p.authorIsAgent)!.authorLabel).toContain("(AI agent)");
    expect(challengeProgress({ joined: 10, completed: 7, goal: 10 }).pct).toBe(70);
  });
});

describe("11 marketplace", () => {
  it("seller trust and listing risk", () => {
    const good = sellerTrust({ fulfilled: 100, disputes: 1, refunds: 1, avgResponseHours: 2, accountAgeDays: 365 });
    const bad = sellerTrust({ fulfilled: 2, disputes: 8, refunds: 5, avgResponseHours: 72, accountAgeDays: 2 });
    expect(good.score).toBeGreaterThan(bad.score);
    expect(bad.escrowRecommended).toBe(true);
    const risky = listingRisk({ title: "FREE MONEY guaranteed returns", description: "send crypto now, wire transfer, act now!!!", sellerScore01: 0.1 });
    expect(risky.action).not.toBe("allow");
  });
});

describe("12 sky school", () => {
  const nodes = [
    { id: "intro", title: "Intro", requires: [], minutes: 10 },
    { id: "deep", title: "Deep", requires: ["intro"], minutes: 30 },
    { id: "quick", title: "Quick win", requires: ["intro"], minutes: 5 },
  ];
  it("skill tree locks, adaptive picks shortest unlocked, certificate id stable", () => {
    expect(skillTreeState(nodes, []).find((n) => n.id === "deep")!.status).toBe("locked");
    expect(adaptiveNextLesson(nodes, ["intro"])!.id).toBe("quick");
    const cert = courseCertificate({ userId: "u1", courseId: "chess-101", completedAt: 123, scorePct: 92 });
    expect(cert.credentialId).toBe(courseCertificate({ userId: "u1", courseId: "chess-101", completedAt: 123, scorePct: 92 }).credentialId);
  });
});

describe("13 charity", () => {
  it("journey timeline and capped matching", () => {
    const journey = charityJourney({ amount: 100, matchMultiplier: 2, matchCap: 50, stage: "matched" });
    expect(journey.matched).toBe(50);
    expect(journey.totalModeled).toBe(150);
    expect(journey.timeline.filter((t) => t.done)).toHaveLength(2);
    expect(journey.disclaimer).toContain("simulated");
  });
});

describe("14 governance", () => {
  it("anti-whale caps weight; simulator warns; plain language", () => {
    const weights = antiWhaleWeights([
      { voter: "whale", balance: 100000, support: true },
      { voter: "a", balance: 60, support: false },
      { voter: "b", balance: 60, support: false },
    ]);
    expect(weights.rows[0]!.weight).toBe(100); // sqrt(100000) capped at 100
    expect(weights.rows[0]!.capped).toBe(true);
    expect(weights.passed).toBe(true); // 100 vs sqrt(60)*2 ≈ 15.5
    const community = antiWhaleWeights([
      { voter: "whale", balance: 10000, support: true },
      ...Array.from({ length: 20 }, (_, i) => ({ voter: `member-${i}`, balance: 100, support: false })),
    ]);
    expect(community.passed).toBe(false); // 100 vs 20*10: community outvotes whale
    expect(proposalSimulator({ treasury: 100, spend: 200, days: 30, dailyInflow: 0 }).affordable).toBe(false);
    expect(plainLanguageProposal({ title: "Fund school", spend: 50, purpose: "build courses", days: 14 })).toContain("Anti-whale");
  });
});

describe("15 decentralized", () => {
  it("defederation drops blocked instances; manifest is content-addressed", () => {
    const relay = relayQueue([
      { id: "1", fromInstance: "good.example", kind: "post", receivedAt: 2 },
      { id: "2", fromInstance: "spam.example", kind: "post", receivedAt: 1 },
    ], ["SPAM.example"]);
    expect(relay.relay).toHaveLength(1);
    expect(relay.droppedFromBlocked).toBe(1);
    const manifest = portabilityManifest({ userId: "u1", posts: ["hello"], credentials: ["cred"] });
    expect(manifest.entries).toHaveLength(2);
    expect(manifest.manifestId).toBe(portabilityManifest({ userId: "u1", posts: ["hello"], credentials: ["cred"] }).manifestId);
  });
});

describe("16 trust & safety", () => {
  it("appeal SLA breaches surface; safety score", () => {
    const now = 100 * 3600000;
    const sla = appealSla([
      { id: "fresh", openedAt: now - 3600000, status: "open", severity: "low" },
      { id: "stale", openedAt: 0, status: "open", severity: "high" },
    ], now);
    expect(sla.rows[0]!.id).toBe("stale");
    expect(sla.breached).toBe(1);
    expect(safetyScore({ reportsUpheld: 95, reportsTotal: 100, appealsOverturned: 1, appealsTotal: 20 }).score).toBeGreaterThan(85);
  });
});

describe("17 daily & play", () => {
  it("karma levels, chosen drops, festival milestones", () => {
    expect(progression(0).level).toBe(1);
    expect(progression(200).level).toBe(3);
    expect(progression(200).note).toContain("never sold");
    const drops = utilityDropChoices("learning");
    expect(drops).toHaveLength(3);
    expect(new Set(drops.map((d) => d.id)).size).toBe(3);
    expect(festivalProgress({ name: "Ignition", points: 130, milestones: [50, 100, 200] })).toMatchObject({ milestonesReached: 2, pointsToNext: 70 });
  });
});
