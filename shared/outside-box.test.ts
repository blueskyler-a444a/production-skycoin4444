import { describe, expect, it } from "vitest";
import {
  ambientMode,
  capsuleStatus,
  chessCoachAnalysis,
  companionReply,
  dreamStudioDraft,
  hopeToHopeNegotiation,
  livingCityMap,
  reputationPassport,
  seasonalTournament,
  skillMatchmaking,
  twinSummary,
  type DigitalTwin,
} from "./outside-box";

describe("outside-box depth upgrades", () => {
  it("SkyGaming: coach, matchmaking, zero-gambling tournaments", () => {
    const analysis = chessCoachAnalysis({ moves: 40, blunders: 1, inaccuracies: 3, bestMovePct: 85 });
    expect(analysis.accuracyPct).toBeGreaterThan(70);
    expect(analysis.coachNote).toContain("HOPE coach");
    const matches = skillMatchmaking([
      { userId: "a", rating: 1200 }, { userId: "b", rating: 1250 },
      { userId: "c", rating: 2000 }, { userId: "d", rating: 2100 },
    ]);
    expect(matches.pairs).toHaveLength(2);
    expect(seasonalTournament({ name: "Ignition Cup", entrants: 64, charityPoolCredits: 500 }).gambling).toContain("zero");
  });
  it("digital twin private; HOPE-to-HOPE needs consent + human approval", () => {
    const twin = (over: Partial<DigitalTwin>): DigitalTwin => ({
      userId: "u", goals: ["learn chess"], skills: ["ts"], busyHours: [9], shareWithHopeNegotiation: true, ...over,
    });
    expect(twinSummary(twin({})).privacy).toContain("private by default");
    expect(hopeToHopeNegotiation({ topic: "scheduling", twinA: twin({}), twinB: twin({ userId: "v" }), proposedHour: 14 }).status).toBe("ready-for-human-approval");
    expect(hopeToHopeNegotiation({ topic: "scheduling", twinA: twin({}), twinB: twin({ userId: "v" }), proposedHour: 9 }).status).toBe("counter-propose");
    expect(hopeToHopeNegotiation({ topic: "scheduling", twinA: twin({ shareWithHopeNegotiation: false }), twinB: twin({ userId: "v" }), proposedHour: 14 }).status).toBe("blocked-no-consent");
  });
  it("living city, capsule, dream studio, passport, ambient, companion", () => {
    const map = livingCityMap([
      { id: "1", kind: "chess", title: "Chess night", neighborhood: "Downtown", startsAt: 1000, karmaOnCheckIn: 10 },
      { id: "2", kind: "charity", title: "Food drive", neighborhood: "South", startsAt: 5000, karmaOnCheckIn: 15 },
    ], 2000);
    expect(map.liveNow).toBe(1);
    expect(map.checkInNote).toContain("never broadcast");
    const capsule = { id: "c1", authorId: "dad", title: "For graduation", unlockAt: 10000, recipients: ["kid"], sealed: true };
    expect(capsuleStatus(capsule, 5000, "kid").canOpen).toBe(false);
    expect(capsuleStatus(capsule, 10000, "kid").canOpen).toBe(true);
    expect(capsuleStatus(capsule, 10000, "stranger").canOpen).toBe(false);
    expect(dreamStudioDraft({ kind: "game", description: "chess roguelike for kids" }).ownership).toContain("Creator owns");
    expect(reputationPassport({ userId: "u1", score01: 0.92, personhoodTier: "strong", badges: ["founder"] }).band).toBe("pillar");
    expect(ambientMode({ localHour: 23, season: "winter", weather: "storm", reducedMotion: false }).motion).toBe("restrained");
    const reply = companionReply({ id: "c", name: "Nova", personality: "warm coach", memoryConsent: false, memories: [] }, "hello");
    expect(reply.companion).toContain("(AI agent)");
    expect(reply.remembered).toBe(false);
  });
});
