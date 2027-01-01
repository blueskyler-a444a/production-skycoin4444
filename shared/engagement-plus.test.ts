import { describe, expect, it } from "vitest";
import {
  activeEvent,
  aggregateAnalytics,
  contributionLeaderboard,
  CoopGoal,
  dailyQuests,
  DEFAULT_NOTIFICATION_PREFS,
  earnedBadges,
  GraceStreak,
  hopeDailyBrief,
  personalDashboard,
  QuestBoard,
  searchEcosystem,
  shouldNotify,
  simulateTreasuryPolicy,
  SpendGuard,
} from "./engagement-plus";
import { EcosystemEconomy } from "./living-ecosystem";

describe("quests and streaks", () => {
  it("daily quests are deterministic and rewards claim once", () => {
    expect(dailyQuests("2027-01-01")).toEqual(dailyQuests("2027-01-01"));
    const quests = dailyQuests("2027-01-01");
    const board = new QuestBoard(quests);
    const quest = quests[0]!;
    expect(board.claim(quest.id)).toBe(0);
    board.advance(quest.id, quest.target);
    expect(board.claim(quest.id)).toBe(quest.rewardCredits);
    expect(board.claim(quest.id)).toBe(0);
    expect(board.completionPct()).toBe(33);
  });

  it("grace day saves a streak; long gaps restart kindly at 1", () => {
    const streak = new GraceStreak();
    expect(streak.recordActivity("2027-01-01").streak).toBe(1);
    expect(streak.recordActivity("2027-01-02").streak).toBe(2);
    const graced = streak.recordActivity("2027-01-04"); // missed Jan 3
    expect(graced).toEqual({ streak: 3, usedGrace: true });
    expect(streak.recordActivity("2027-01-10").streak).toBe(1);
    expect(streak.recordActivity("2027-01-10").streak).toBe(1); // same day idempotent
  });

  it("quest rewards keep economy accounting reconciled", () => {
    const economy = new EcosystemEconomy(10_000);
    const board = new QuestBoard(dailyQuests("2027-01-02"));
    for (const quest of dailyQuests("2027-01-02")) {
      board.advance(quest.id, quest.target);
      const reward = board.claim(quest.id);
      if (reward > 0) economy.reward("skyler", reward, `quest ${quest.id}`);
    }
    expect(economy.balance("skyler")).toBeGreaterThan(0);
    expect(economy.reconcile().ok).toBe(true);
  });
});

describe("contribution, badges, events, co-op", () => {
  it("leaderboard ignores spending (no pay-to-win)", () => {
    const board = contributionLeaderboard([
      { userId: "whale", learning: 0, charity: 0, marketplace: 0, agentTasks: 0, social: 0, spending: 1_000_000 },
      { userId: "helper", learning: 5, charity: 5, marketplace: 0, agentTasks: 0, social: 0, spending: 0 },
    ]);
    expect(board[0]!.userId).toBe("helper");
    expect(board[1]!.score).toBe(0);
  });

  it("badges, seasonal events, and co-op goals", () => {
    expect(earnedBadges({ quests: 1, streak: 7, charity: 3 })).toEqual(["first-quest", "week-streak"]);
    const event = { id: "new-year", name: "New Year Kickoff", startsOn: "2027-01-01", endsOn: "2027-01-07", rewardMultiplier: 2 };
    expect(activeEvent([event], "2027-01-03")?.id).toBe("new-year");
    expect(activeEvent([event], "2027-02-01")).toBeNull();
    const coop = new CoopGoal(100, "Fund 100 modeled meals");
    expect(coop.contribute(40).pct).toBe(40);
    expect(coop.contribute(60).reached).toBe(true);
  });
});

describe("anti-dark-pattern guardrails", () => {
  it("notifications respect quiet hours, categories, and daily cap", () => {
    expect(shouldNotify(DEFAULT_NOTIFICATION_PREFS, "quests", 10, 0)).toBe(true);
    expect(shouldNotify(DEFAULT_NOTIFICATION_PREFS, "quests", 23, 0)).toBe(false); // quiet
    expect(shouldNotify(DEFAULT_NOTIFICATION_PREFS, "quests", 7, 0)).toBe(false); // quiet
    expect(shouldNotify(DEFAULT_NOTIFICATION_PREFS, "quests", 10, 5)).toBe(false); // cap
    expect(shouldNotify({ ...DEFAULT_NOTIFICATION_PREFS, categories: { quests: false } }, "quests", 10, 0)).toBe(false);
    expect(shouldNotify({ ...DEFAULT_NOTIFICATION_PREFS, enabled: false }, "quests", 10, 0)).toBe(false);
  });

  it("spending cap and cooldown block excess", () => {
    const guard = new SpendGuard(100, 60_000);
    const t0 = Date.parse("2027-01-01T12:00:00Z");
    expect(guard.trySpend(60, t0).ok).toBe(true);
    expect(guard.trySpend(10, t0 + 1000).ok).toBe(false); // cooldown
    expect(guard.trySpend(50, t0 + 61_000).ok).toBe(false); // cap
    expect(guard.trySpend(40, t0 + 61_000).ok).toBe(true);
  });
});

describe("useful surfaces", () => {
  it("daily brief, search, dashboard, analytics, treasury sim", () => {
    const brief = hopeDailyBrief({ name: "Skyler", quests: dailyQuests("2027-01-01"), streak: 3, coopPct: 40 });
    expect(brief).toContain("(AI agent)");
    expect(brief).toContain("3-day streak");
    const results = searchEcosystem([
      { id: "1", kind: "course", title: "Chess basics", body: "Learn openings" },
      { id: "2", kind: "listing", title: "Chess board", body: "Wooden set" },
      { id: "3", kind: "listing", title: "Quilt", body: "Handmade" },
    ], "chess");
    expect(results.map((r) => r.id)).toEqual(["1", "2"]);
    expect(personalDashboard({ questsDone: 2, questsTotal: 3, streak: 5, badges: ["first-quest"], credits: 120, contributionScore: 42 }).questPct).toBe(67);
    const analytics = aggregateAnalytics([
      ...Array.from({ length: 6 }, () => ({ cohort: "school", value: 10 })),
      { cohort: "tiny", value: 99 },
    ]);
    expect(analytics.school).toEqual({ count: 6, total: 60 });
    expect(analytics.tiny).toBe("suppressed");
    const policy = simulateTreasuryPolicy({ dailyVolume: 10_000, days: 30, feePct: 0.1, charityShareOfFee: 0.4, burnShareOfFee: 0.2 });
    expect(policy.treasury + policy.charity + policy.burned).toBeCloseTo(30_000);
  });
});
