import { describe, expect, it } from "vitest";
import {
  LAWFUL_FRONTIER_GUARDRAILS, SKY_GAMES, gamesFor, chessTimeControl, puzzleRushScore,
  hopeCoachMove, chessTrainerPlan, clubLeagueStandings, simulEvent, kidChessSchool,
  reversiFlips, checkersCaptureAvailable, goScoreEstimate, towerDefenseWave,
  cityBuilderTick, tradingLeagueScore, wordDuelScore, triviaLeague, languageGame,
  liveQuizBattle, agentTeammatePolicy, familyGameNight, communityBossBattle,
  creatorGamePublish, creatorRevenueSplit, gameJam, tournamentBracket,
  charityPoolAllocation, spectateReplay, eloUpdate, fairMatchmaking, antiCheatSignals,
  parentalGameControls, PredictionInfoMarket, calibrationReport, agentReputationV2,
  treasuryPolicySim, predicateCommitment, personhoodTier, ForwardSecretRatchet,
  twinGroupScheduling, dreamStudioPipeline, livingMapQuest, verifiableRarity,
  provablyFairCommit, provablyFairOutcome, verifyProvablyFair,
} from "./sky-gaming-frontier";

describe("guardrails + catalog", () => {
  it("bans gambling/evasion/laundering/scams/pumping; every game skill-based", () => {
    expect(LAWFUL_FRONTIER_GUARDRAILS.banned).toContain("gambling");
    expect(LAWFUL_FRONTIER_GUARDRAILS.banned).toContain("money laundering");
    expect(SKY_GAMES.length).toBeGreaterThanOrEqual(20);
    expect(SKY_GAMES.every((g) => g.skillBased && !g.gambling && !g.payToWin)).toBe(true);
    expect(gamesFor({ kidSafeOnly: true }).every((g) => g.kidSafe)).toBe(true);
    expect(gamesFor({ category: "chess" }).length).toBe(4);
  });
});

describe("chess universe", () => {
  it("time controls, puzzle rush, coach, trainer, league, simul, kid school", () => {
    expect(chessTimeControl("blitz").baseSec).toBe(180);
    expect(puzzleRushScore({ solved: 20, failed: 2, secondsUsed: 170 }).score).toBe(190);
    expect(hopeCoachMove({ centipawnLoss: 350, bestMove: "Nf3", playedMove: "Qh5", phase: "opening" }).verdict).toBe("blunder");
    expect(hopeCoachMove({ centipawnLoss: 10, bestMove: "Nf3", playedMove: "Nf3", phase: "middlegame" }).verdict).toBe("good");
    expect(chessTrainerPlan({ rating: 900, focus: "endgame" }).band).toBe("foundations");
    expect(clubLeagueStandings([{ player: "a", wins: 3, draws: 1, losses: 0 }, { player: "b", wins: 3, draws: 0, losses: 1 }])[0]!.player).toBe("a");
    expect(simulEvent({ host: "skyler", hostRating: 1800, boards: 20, charityPoolCredits: 500 }).gambling).toBe("none");
    expect(() => simulEvent({ host: "x", hostRating: 1, boards: 99, charityPoolCredits: 0 })).toThrow();
    const kid = kidChessSchool({ ageBand: "under-13", parentApproved: false, chatEnabled: true });
    expect(kid.allowed).toBe(false);
    expect(kid.publicProfile).toContain("never");
  });
});

describe("strategy & mind", () => {
  it("reversi, checkers, go, tower, city, trading league", () => {
    const board = ["........","........","........","...WB...","...BW...","........","........","........"];
    expect(reversiFlips(board, 2, 3, "B")).toBe(1);
    expect(reversiFlips(board, 3, 3, "B")).toBe(0);
    const pieces = [{ row: 5, col: 2, color: "red" as const, king: false }, { row: 4, col: 3, color: "black" as const, king: false }];
    expect(checkersCaptureAvailable(pieces, new Set(["5,2", "4,3"]), "red")).toBe(true);
    expect(goScoreEstimate({ blackStones: 40, whiteStones: 38, blackTerritory: 34, whiteTerritory: 28 }).leader).toBe("black"); // 74 vs 72.5 incl. 6.5 komi
    expect(towerDefenseWave({ wave: 3, towers: 6, creditsEarned: 0 }).held).toBe(true);
    expect(cityBuilderTick({ population: 1000, happiness01: 0.8, treasuryCredits: 100, mapPinsActive: 3 }).population).toBeGreaterThan(1000);
    expect(tradingLeagueScore({ returnPct: 12, maxDrawdownPct: 4, trades: 20, ruleBreaks: 0 }).eligible).toBe(true);
    expect(tradingLeagueScore({ returnPct: 12, maxDrawdownPct: 4, trades: 20, ruleBreaks: 1 }).eligible).toBe(false);
  });
});

describe("word, coop, creator, seasonal", () => {
  it("scores and flows", () => {
    expect(wordDuelScore({ word: "jazz", timeSec: 5, streak: 3 }).points).toBeGreaterThan(10);
    expect(triviaLeague({ subject: "chess", correct: 19, total: 20, secondsPerQuestion: 4 }).certificateEligible).toBe(true);
    expect(languageGame({ language: "es", phrasesCorrect: 8, phrasesTotal: 10, partnerVerified: false }).safety).toContain("labeled AI");
    expect(liveQuizBattle({ players: 100, questions: 10, charityPoolCredits: 200 }).prizes).toContain("never cash");
    expect(agentTeammatePolicy({ agentId: "hope", difficulty: "medium", humanCount: 2 }).labeled).toBe(true);
    expect(familyGameNight({ kidIds: ["k1"], parentApproved: true, minutes: 999 }).sessionCapMinutes).toBe(120);
    expect(communityBossBattle({ participants: 100, damagePerParticipant: 10, bossHp: 900, charityPoolCredits: 500 }).charityReleasedCredits).toBe(500);
    const pub = creatorGamePublish({ creatorId: "skyler", title: "Chess Roguelike", priceCredits: 100, kidSafe: true });
    expect(pub.sku).toMatch(/^GAME-/);
    const split = creatorRevenueSplit({ salesCredits: 1000 });
    expect(split.creator + split.charity + split.platform).toBe(1000);
    expect(gameJam({ theme: "hope", entrants: 30, days: 7 }).prizes).toContain("karma");
    const bracket = tournamentBracket([{ player: "a", rating: 2000 }, { player: "b", rating: 1500 }, { player: "c", rating: 1200 }, { player: "d", rating: 1000 }]);
    expect(bracket.matches[0]).toMatchObject({ a: "a", b: "d" });
    expect(charityPoolAllocation({ poolCredits: 1000, winners: [{ player: "a", place: 1, charityId: "food-bank" }] })[0]!.directedCredits).toBe(500);
    expect(spectateReplay({ matchId: "m1", playersConsent: false, commentatorAgent: true }).spectating).toContain("blocked");
  });
});

describe("fair play", () => {
  it("elo, matchmaking, anti-cheat, parental", () => {
    const elo = eloUpdate({ ratingA: 1500, ratingB: 1500, scoreA: 1 });
    expect(elo.ratingA).toBe(1516); expect(elo.ratingB).toBe(1484);
    const mm = fairMatchmaking([
      { userId: "a", rating: 1500, personhoodVerified: true },
      { userId: "b", rating: 1550, personhoodVerified: true },
      { userId: "bot", rating: 1500, personhoodVerified: false },
    ]);
    expect(mm.pairs).toHaveLength(1); expect(mm.excludedUnverified).toEqual(["bot"]);
    expect(antiCheatSignals({ engineMatchPct: 97, moveTimeVarianceMs: 10, ratingJump30d: 500, duplicateAccounts: 1 }).action).toContain("human review");
    expect(parentalGameControls({ ageBand: "under-13", dailyMinuteCap: 999, allowChat: true, allowCreatorGames: true }).chat).toBe("off");
  });
});

describe("lawful frontier", () => {
  it("prediction info market: caps, consensus, calibration, no cash-out", () => {
    const m = new PredictionInfoMarket("Will Fayetteville chess night fill 20 boards?");
    m.forecast("a", 0.8, 50); m.forecast("b", 0.6, 50);
    expect(m.consensus()).toBe(0.7);
    expect(() => m.forecast("whale", 0.9, 10000)).toThrow(/capped/);
    const resolved = m.resolve(true);
    expect(resolved.scores[0]!.userId).toBe("a");
    expect(resolved.note).toContain("no payouts");
    expect(calibrationReport([{ probYes: 0.9, outcomeYes: true }, { probYes: 0.1, outcomeYes: false }]).verdict).toContain("excellent");
  });
  it("agent reputation + treasury policy simulation with approval gate", () => {
    expect(agentReputationV2({ completed: 95, disputed: 3, refunded: 2, onTimePct: 98, auditReceipts: 50 }).tier).toBe("pillar");
    const t = treasuryPolicySim({ treasuryCredits: 10000, inflowCredits: 1000, reservePct: 20, charityPct: 10, burnPct: 5, agentOpsCapCredits: 300, requestedSpendCredits: 900 });
    expect(t.approvedSpend).toBe(300); expect(t.requiresHumanApproval).toBe(true);
    expect(() => treasuryPolicySim({ treasuryCredits: 0, inflowCredits: 0, reservePct: 60, charityPct: 60, burnPct: 0, agentOpsCapCredits: 0, requestedSpendCredits: 0 })).toThrow();
  });
  it("predicate disclosure, personhood, forward secrecy ratchet", () => {
    const p = predicateCommitment({ holderSecret: "s", predicate: "karma-band>=trusted", satisfied: true, context: "tournament-entry" });
    expect(p.commitment).toHaveLength(64); expect(p.note).toContain("never disclosed");
    expect(personhoodTier({ challengePassed: true, vouches: 3, accountAgeDays: 120, duplicateSignals: 0 }).tier).toBe("verified-human");
    const r = new ForwardSecretRatchet("shared");
    const k1 = r.nextMessageKey(), k2 = r.nextMessageKey();
    expect(k1.keyFingerprint).not.toBe(k2.keyFingerprint);
    expect(r.note()).toContain("does not expose");
  });
  it("twin scheduling, dream studio, living map", () => {
    const s = twinGroupScheduling([
      { userId: "a", busyHours: [9], consent: true }, { userId: "b", busyHours: [10], consent: true },
    ], [9, 10, 11]);
    expect(s.viableHours).toEqual([11]); expect(s.requiresHumanApproval).toBe(true);
    expect(twinGroupScheduling([{ userId: "a", busyHours: [], consent: false }], [11]).blockedByConsent).toEqual(["a"]);
    expect(dreamStudioPipeline({ kind: "game", description: "chess roguelike", creatorApprovedDraft: true }).currentStage).toBe("safety review");
    expect(livingMapQuest({ pinsVisited: 5, pinsTotal: 10, charityPins: 2 }).karmaEarned).toBe(45);
  });
  it("verifiable rarity + provably fair earned-only transparent odds", () => {
    const rarity = verifiableRarity({ collectibleId: "founder-badge", totalSupply: 100, claimed: 40, traitCounts: { gold: 5, blue: 50 } });
    expect(rarity.remaining).toBe(60); expect(rarity.traits[0]!.trait).toBe("gold");
    expect(rarity.acquisition).toContain("never loot boxes");
    const commit = provablyFairCommit("seed-4444");
    expect(verifyProvablyFair({ serverSeed: "seed-4444", commitment: commit.commitment })).toBe(true);
    expect(verifyProvablyFair({ serverSeed: "wrong", commitment: commit.commitment })).toBe(false);
    const odds = [{ prize: "badge", probability: 0.1 }, { prize: "karma-10", probability: 0.9 }];
    const out = provablyFairOutcome({ serverSeed: "seed-4444", userId: "skyler", nonce: 1, odds });
    expect(["badge", "karma-10"]).toContain(out.prize); expect(out.cashOut).toBe("never");
    expect(() => provablyFairOutcome({ serverSeed: "s", userId: "u", nonce: 1, odds: [{ prize: "x", probability: 0.5 }] })).toThrow(/sum to exactly 1/);
  });
});
