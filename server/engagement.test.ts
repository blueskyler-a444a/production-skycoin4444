import { describe, expect, it } from "vitest";
import {
  DAILY_QUESTS,
  ENGAGEMENT_RANKS,
  applyStreakMultiplier,
  nextStreak,
  questMatchesAction,
  rankFromXp,
  streakMultiplier,
} from "@shared/engagement";
import {
  claimDailyQuest,
  getDailyQuests,
  getEngagementHud,
  getEngagementLeaderboard,
  heartbeatDailySignIn,
  listActivityTicker,
  recordEngagement,
} from "./engagement-store";
import { createThread, getCatalog, reactToPost, replyToThread } from "./imageboards-store";
import { appRouter } from "./routers";

describe("engagement ranks, streaks, and quests", () => {
  it("maps XP onto cyber-noir rank tiers", () => {
    expect(rankFromXp(0).rank.label).toBe("Initiate");
    expect(rankFromXp(100).rank.label).toBe("Cipher");
    expect(rankFromXp(300).rank.label).toBe("Operator");
    expect(rankFromXp(700).rank.label).toBe("Netrunner");
    expect(rankFromXp(1500).rank.label).toBe("Architect");
    expect(rankFromXp(3000).rank.label).toBe("Legend");
    expect(ENGAGEMENT_RANKS).toHaveLength(6);
  });

  it("applies the daily streak bonus multiplier", () => {
    expect(streakMultiplier(1)).toBe(1);
    expect(streakMultiplier(3)).toBe(1.5);
    expect(streakMultiplier(7)).toBe(2);
    expect(streakMultiplier(14)).toBe(3);
    expect(applyStreakMultiplier(10, 7)).toBe(20);
  });

  it("advances or resets streaks across UTC days", () => {
    expect(nextStreak(4, "2026-12-22", "2026-12-23")).toBe(5);
    expect(nextStreak(4, "2026-12-23", "2026-12-23")).toBe(4);
    expect(nextStreak(4, "2026-12-20", "2026-12-23")).toBe(1);
  });

  it("maps daily quests onto concrete ecosystem actions", () => {
    expect(DAILY_QUESTS).toHaveLength(5);
    expect(questMatchesAction("boards", "boardReply")).toBe(true);
    expect(questMatchesAction("arcade", "charityWager")).toBe(true);
    expect(questMatchesAction("explore", "languagePractice")).toBe(true);
    expect(questMatchesAction("school", "marketplaceShop")).toBe(false);
  });
});

function uniqueEngagementUser(offset: number) {
  return 1_500_000 + ((Date.now() + offset * 997 + Math.floor(Math.random() * 10_000)) % 400_000_000);
}

describe("engagement store endpoints", () => {
  it("awards XP, streaks, badges, and HUD state for a signed-in user", async () => {
    const userId = uniqueEngagementUser(1);
    const first = await heartbeatDailySignIn(userId);
    expect(first.alreadyCounted).toBe(false);
    const second = await heartbeatDailySignIn(userId);
    expect(second.alreadyCounted).toBe(true);
    await recordEngagement(userId, "boardPost");
    await recordEngagement(userId, "schoolLesson");
    const hud = await getEngagementHud(userId);
    expect(hud.signedIn).toBe(true);
    expect(hud.xp).toBeGreaterThanOrEqual(15 + 12 + 20);
    expect(hud.streak).toBeGreaterThanOrEqual(1);
    expect(hud.badges.some((badge) => badge.id === "first-flame" && badge.earned)).toBe(true);
  });

  it("lists daily quests and pays a sandbox faucet claim once", async () => {
    const userId = uniqueEngagementUser(2);
    await heartbeatDailySignIn(userId);
    const quests = await getDailyQuests(userId);
    const signin = quests.quests.find((quest) => quest.id === "signin");
    expect(signin?.completed).toBe(true);
    const claimed = await claimDailyQuest(userId, "signin");
    expect(claimed.success).toBe(true);
    if (claimed.success) expect(claimed.amount).toBeGreaterThan(0);
    const again = await claimDailyQuest(userId, "signin");
    expect(again.success).toBe(false);
  });

  it("returns leaderboard rows and a live activity ticker", async () => {
    await recordEngagement(uniqueEngagementUser(3), "charityWager", { charityPoints: 4, won: true });
    const xpBoard = await getEngagementLeaderboard("xp");
    const streakBoard = await getEngagementLeaderboard("streak");
    const charityBoard = await getEngagementLeaderboard("charity");
    expect(xpBoard.length).toBeGreaterThan(0);
    expect(streakBoard.length).toBeGreaterThan(0);
    expect(charityBoard.some((row) => row.charity >= 4)).toBe(true);
    const ticker = await listActivityTicker(8);
    expect(ticker.length).toBeGreaterThan(0);
  });
});

describe("imageboard engagement upgrades", () => {
  it("sorts catalogs, bumps replies, and records reaction chips", async () => {
    const userId = uniqueEngagementUser(4);
    const created = await createThread({
      slug: "general",
      subject: "Engagement thread",
      content: ">greentext still works\nQuote later",
      actor: { userId, username: "tester" },
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    const reply = await replyToThread({
      threadId: created.threadId,
      content: ">>" + created.postId + " bumping this lawful thread",
      actor: { userId, username: "tester" },
    });
    expect(reply.success).toBe(true);
    const hot = await getCatalog("general", null, "hot");
    const newest = await getCatalog("general", null, "new");
    const top = await getCatalog("general", null, "top");
    expect(hot?.threads.length).toBeGreaterThan(0);
    expect(newest?.threads.length).toBeGreaterThan(0);
    expect(top?.threads[0]?.replyCount).toBeGreaterThanOrEqual(0);
    const reacted = await reactToPost({
      postId: created.postId,
      reaction: "fire",
      actor: { userId },
    });
    expect(reacted.success).toBe(true);
  });
});

describe("engagement router", () => {
  it("exposes HUD, quests, ticker, and leaderboard procedures", () => {
    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as any,
      res: { clearCookie: () => {} } as any,
    });
    expect(caller.engagement.hud).toBeTypeOf("function");
    expect(caller.engagement.quests).toBeTypeOf("function");
    expect(caller.engagement.ticker).toBeTypeOf("function");
    expect(caller.engagement.leaderboard).toBeTypeOf("function");
    expect(caller.boards.react).toBeTypeOf("function");
  });
});
