import { describe, expect, it } from "vitest";
import {
  isoWeekKey,
  karmaForCharitySpend,
  modeledImpactBundle,
  moderateConfession,
  redemptionRankFor,
  roundUpExtra,
  tallyCauseVotes,
} from "@shared/good-karma";
import {
  castCauseVote,
  cheerMistakeJar,
  completeGoodDeed,
  dropMistakeJar,
  getCauseVoteBoard,
  getKarmaProfile,
  listGoodDeeds,
  matchMistakeJar,
  setRoundUpPreference,
} from "./good-karma-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint77-${id}`, name: `sprint77-${id}`, username: `sprint77-${id}` });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

describe("Sprint 77 Good Karma math and moderation", () => {
  it("progresses redemption ranks from Turning It Around to 4444 Guardian", () => {
    expect(redemptionRankFor(0).rank.label).toBe("Turning It Around");
    expect(redemptionRankFor(40).rank.label).toBe("Second Chance");
    expect(redemptionRankFor(150).rank.label).toBe("Kindness Builder");
    expect(redemptionRankFor(400).rank.label).toBe("Community Pillar");
    expect(redemptionRankFor(1000).rank.label).toBe("4444 Guardian");
    expect(redemptionRankFor(20).progress).toBeGreaterThan(0);
  });

  it("computes round-up extras and 2x karma", () => {
    expect(roundUpExtra(10, "off")).toBe(0);
    expect(roundUpExtra(10, "plus10")).toBe(1);
    expect(roundUpExtra(10, "plus25")).toBe(3);
    expect(roundUpExtra(1, "plus10")).toBe(1);
    expect(karmaForCharitySpend(5, false)).toBe(5);
    expect(karmaForCharitySpend(5, true)).toBe(10);
  });

  it("strips XSS and blocks doxxing or illegal notes", () => {
    expect(moderateConfession('<script>alert(1)</script>late night')).toMatchObject({ ok: true });
    const cleaned = moderateConfession('<img src=x onerror=alert(1)> stayed up gaming');
    expect(cleaned.ok).toBe(true);
    if (cleaned.ok) expect(cleaned.text).not.toMatch(/<|onerror/i);
    expect(moderateConfession("email me at kid@example.com").ok).toBe(false);
    expect(moderateConfession("call 415-555-1212").ok).toBe(false);
    expect(moderateConfession("sell fentanyl tonight").ok).toBe(false);
  });

  it("tallies karma-weighted cause votes into percentages", () => {
    const tally = tallyCauseVotes([
      { causeId: "youth-mental-health", weight: 50 },
      { causeId: "clean-water", weight: 50 },
    ], 100);
    const youth = tally.find((row) => row.causeId === "youth-mental-health");
    const water = tally.find((row) => row.causeId === "clean-water");
    expect(youth?.percent).toBe(50);
    expect(water?.percent).toBe(50);
    expect((youth?.allocatedSky444t ?? 0) + (water?.allocatedSky444t ?? 0)).toBeGreaterThan(0);
    expect(modeledImpactBundle(10).mealsFunded).toBeGreaterThan(0);
    expect(isoWeekKey(new Date("2026-12-23T00:00:00Z"))).toMatch(/^2026-W/);
  });
});

describe("Sprint 77 Mistake Jar, Round-Up, deeds, and votes", () => {
  it("drops coins, awards karma, cheers, and matches once", async () => {
    await seedUser(77001);
    await seedUser(77002);
    await creditSandboxAmount(77001, 200, "sandboxStarterGrant", "sprint77-jar");
    await creditSandboxAmount(77002, 200, "sandboxStarterGrant", "sprint77-match");
    const dropped = await dropMistakeJar({
      userId: 77001,
      amount: 5,
      causeId: "youth-mental-health",
      confession: "Stayed up gaming until 4 AM — putting 5 coins in the jar",
      anonymous: true,
    });
    expect(dropped.success, "message" in dropped ? dropped.message : "").toBe(true);
    if (!dropped.success) return;
    expect(dropped.drop.anonymous).toBe(true);
    expect(dropped.karma.karmaScore).toBeGreaterThanOrEqual(5);
    const cheered = await cheerMistakeJar(77002, dropped.drop.id);
    expect(cheered.success, "message" in cheered ? cheered.message : "").toBe(true);
    const cheerAgain = await cheerMistakeJar(77002, dropped.drop.id);
    expect(cheerAgain.success).toBe(false);
    const matched = await matchMistakeJar(77002, dropped.drop.id);
    expect(matched.success, "message" in matched ? matched.message : "").toBe(true);
    const matchAgain = await matchMistakeJar(77002, dropped.drop.id);
    expect(matchAgain.success).toBe(false);
  });

  it("stores round-up preference and doubles karma math", async () => {
    await seedUser(77011);
    const saved = await setRoundUpPreference(77011, "plus25");
    expect(saved.success).toBe(true);
    const profile = await getKarmaProfile(77011);
    expect(profile.roundUpPreference).toBe("plus25");
    expect(profile.karmaScore).toBeGreaterThanOrEqual(8);
    expect(karmaForCharitySpend(8, profile.roundUpPreference !== "off")).toBe(16);
  });

  it("completes a good deed idempotently", async () => {
    await seedUser(77021);
    const deeds = await listGoodDeeds();
    const bounty = deeds[0];
    expect(bounty).toBeTruthy();
    const first = await completeGoodDeed(77021, bounty.id, "Called home");
    expect(first.success).toBe(true);
    const second = await completeGoodDeed(77021, bounty.id, "Called home again");
    expect(second.success).toBe(true);
    if (second.success) expect(second.alreadyCompleted).toBe(true);
  });

  it("records a weekly karma-weighted cause vote", async () => {
    await seedUser(77031);
    await creditSandboxAmount(77031, 50, "sandboxStarterGrant", "sprint77-vote");
    await dropMistakeJar({ userId: 77031, amount: 25, causeId: "clean-water", anonymous: false });
    const voted = await castCauseVote(77031, "clean-water");
    expect(voted.success).toBe(true);
    const board = await getCauseVoteBoard(77031);
    expect(board.myVote).toBe("clean-water");
    const water = board.causes.find((cause) => cause.id === "clean-water");
    expect((water?.weight ?? 0)).toBeGreaterThan(0);
  });
});
