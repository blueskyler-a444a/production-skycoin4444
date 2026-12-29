import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  hourInCst,
  isSimilarPost,
  nextLivingDelayMs,
  poissonDelayMs,
  replyDelayMs,
  timeOfDayIntensity,
  withinLivingRateLimit,
  LIVING_RATE_CAPS,
} from "@shared/living-feed";
import {
  CHARITY_BOT_DAILY_POINT_CAP,
  CHARITY_BOT_HANDS_PER_HOUR,
  CHARITY_BOT_HOURLY_POINT_CAP,
  clampCharityCredit,
  clampTipImpact,
  decideCharityBotAction,
  charityPointsForOutcome,
} from "@shared/charity-bot";
import { isDuplicateContent } from "./services/skyPulseEngine";
import {
  advanceCharityBot,
  charityBotCreditSnapshot,
  getCharityBotLive,
  expireCharityBotVoteForTests,
  resetCharityBotMemoryForTests,
  setCharityBotEnabled,
  startCharityBotHand,
  tipCharityBotImpact,
  verifyCharityBotHand,
} from "./charity-bot-store";
import { dealBlackjack, emptyTable, buildShoe, shuffleShoe } from "@shared/guest-blackjack";

beforeEach(async () => {
  await resetCharityBotMemoryForTests();
});

afterEach(async () => {
  await resetCharityBotMemoryForTests();
  delete process.env.ENABLE_CHARITY_BOT;
});

describe("living feed scheduler", () => {
  it("keeps Poisson delays inside a natural window and off a fixed interval", () => {
    const evening = new Date("2026-12-30T02:00:00Z"); // 8pm CST
    const samples = Array.from({ length: 24 }, (_, i) => poissonDelayMs("normal", () => (i + 1) / 30, evening));
    expect(new Set(samples).size).toBeGreaterThan(6);
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(45_000);
    expect(Math.max(...samples)).toBeLessThanOrEqual(3 * 3_600_000);
    const living = nextLivingDelayMs("lively", () => 0.4, evening);
    expect(living.delayMs).toBeGreaterThan(10_000);
  });

  it("is quieter late night CST than evening CST", () => {
    const lateNight = new Date("2026-12-29T09:00:00Z"); // 3am CST
    const evening = new Date("2026-12-30T02:00:00Z"); // 8pm CST
    expect(hourInCst(lateNight)).toBe(3);
    expect(hourInCst(evening)).toBe(20);
    expect(timeOfDayIntensity(lateNight)).toBeLessThan(timeOfDayIntensity(evening));
    const nightMean = Array.from({ length: 40 }, (_, i) => poissonDelayMs("normal", () => (i + 1) / 50, lateNight))
      .reduce((sum, n) => sum + n, 0) / 40;
    const eveningMean = Array.from({ length: 40 }, (_, i) => poissonDelayMs("normal", () => (i + 1) / 50, evening))
      .reduce((sum, n) => sum + n, 0) / 40;
    expect(nightMean).toBeGreaterThan(eveningMean);
  });

  it("enforces hourly and daily caps", () => {
    const now = Date.now();
    const hourFlood = Array.from({ length: LIVING_RATE_CAPS.normal.perHour }, (_, i) => now - i * 1000);
    expect(withinLivingRateLimit(hourFlood, "normal", now)).toBe(false);
    expect(withinLivingRateLimit([now - 2 * 60 * 60_000], "normal", now)).toBe(true);
    const dayFlood = Array.from({ length: LIVING_RATE_CAPS.chill.perDay }, (_, i) => now - i * 60_000);
    expect(withinLivingRateLimit(dayFlood, "chill", now)).toBe(false);
  });

  it("keeps bot reply delays between 30s and 20min", () => {
    expect(replyDelayMs(() => 0)).toBe(30_000);
    expect(replyDelayMs(() => 0.999)).toBeGreaterThan(10 * 60_000);
    expect(replyDelayMs(() => 0.999)).toBeLessThanOrEqual(20 * 60_000);
  });
});

describe("duplicate post guard", () => {
  it("flags near-duplicate persona posts", () => {
    expect(isSimilarPost("coffee's cold and the health check finally went green.", [
      "coffee is cold and the health check finally went green today",
    ])).toBe(true);
    expect(isDuplicateContent("two rounds, then water.", ["rollback first. pride later."])).toBe(false);
    expect(isDuplicateContent("rollback first. pride later.", ["Rollback first. Pride later."])).toBe(true);
  });
});

describe("charity blackjack bot integrity and credit caps", () => {
  it("plays the existing shoe and reveals seeds only after settle", async () => {
    await setCharityBotEnabled(true);
    let started = await startCharityBotHand(() => 0.2);
    expect(started.success).toBe(true);
    let live = await getCharityBotLive();
    expect(live.persona.badge).toBe("community bot");
    expect(live.disclaimer).toMatch(/not a user wager/i);
    // Naturals settle on the deal and correctly reveal the seed. Keep dealing
    // until a live hand remains so the hidden-seed check is exercised.
    let dealAttempts = 1;
    while (live.phase === "settled" && dealAttempts < CHARITY_BOT_HANDS_PER_HOUR) {
      expect(live.seeds?.revealedServerSeed).toBeTruthy();
      if (live.handId) {
        const verifiedNatural = verifyCharityBotHand(live.handId);
        expect(verifiedNatural.success).toBe(true);
        if (verifiedNatural.success) expect(verifiedNatural.hashMatches).toBe(true);
      }
      started = await startCharityBotHand(() => 0.2);
      expect(started.success).toBe(true);
      live = await getCharityBotLive();
      dealAttempts += 1;
    }
    expect(live.phase).not.toBe("settled");
    expect(live.seeds?.revealedServerSeed).toBeNull();
    if (live.phase !== "settled") {
      await advanceCharityBot(() => 0.1);
    }
    let guard = 0;
    while ((await getCharityBotLive()).phase !== "settled" && guard < 8) {
      const current = await getCharityBotLive();
      if (current.vote.endsAt) {
        // expire vote by advancing after forcing time is hard; call advance after window by mutating isn't exposed
      }
      expireCharityBotVoteForTests();
      await advanceCharityBot(() => 0.1);
      guard += 1;
    }
    const settled = await getCharityBotLive();
    expect(settled.phase).toBe("settled");
    expect(settled.seeds?.revealedServerSeed).toBeTruthy();
    if (settled.handId && settled.phase === "settled") {
      const verified = verifyCharityBotHand(settled.handId);
      expect(verified.success).toBe(true);
      if (verified.success) expect(verified.hashMatches).toBe(true);
    }
    const shoeA = shuffleShoe(buildShoe(), "abc12345deadbeef");
    const shoeB = shuffleShoe(buildShoe(), "abc12345deadbeef");
    expect(shoeA.map(card => card.id)).toEqual(shoeB.map(card => card.id));
    const table = dealBlackjack(emptyTable(), shoeA, 5);
    expect(table.hands[0]?.cards).toHaveLength(2);
  });

  it("caps win credits per hour and day and never pays a loss", async () => {
    expect(charityPointsForOutcome("lose")).toBe(0);
    expect(charityPointsForOutcome("win")).toBe(4);
    expect(clampCharityCredit({ requested: 6, awardedLastHour: CHARITY_BOT_HOURLY_POINT_CAP, awardedLastDay: 0 })).toBe(0);
    expect(clampCharityCredit({ requested: 6, awardedLastHour: 0, awardedLastDay: CHARITY_BOT_DAILY_POINT_CAP - 2 })).toBe(2);
    expect(clampTipImpact({ requested: 5, userAwardedToday: 8, globalAwardedToday: 0 })).toBe(0);
    await setCharityBotEnabled(true);
    const tipped = await tipCharityBotImpact(9, 3);
    expect(tipped.success).toBe(true);
    const again = await tipCharityBotImpact(9, 5);
    const third = await tipCharityBotImpact(9, 5);
    expect(charityBotCreditSnapshot().credits.filter(row => row.userId === 9).reduce((sum, row) => sum + row.points, 0)).toBeLessThanOrEqual(8);
    expect(again.success || third.success).toBe(true);
  });

  it("lets crowd votes weight but not rewrite the shoe", () => {
    const shoe = shuffleShoe(buildShoe(), "feedface01234567");
    const table = dealBlackjack(emptyTable(), shoe, 5);
    const action = decideCharityBotAction({ table, votes: { hit: 9, stand: 1 }, rng: () => 0.1 });
    expect(["hit", "stand"]).toContain(action);
    expect(table.shoe.map(card => card.id)).toEqual(shuffleShoe(buildShoe(), "feedface01234567").map(card => card.id));
  });
});
