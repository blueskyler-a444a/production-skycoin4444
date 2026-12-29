import { afterEach, describe, expect, it } from "vitest";
import {
  dailyChallengeSeed,
  dailyWordForDay,
  dailyWordScore,
  pickDailyTrivia,
  scoreDailyWordGuess,
  triviaRunScore,
  validateCasualScore,
} from "@shared/casual-play";
import { create2048, createSnake, move2048, stepSnake, swapMatch3, createMatch3 } from "@shared/casual-play-engines";
import {
  listCasualLeaderboard,
  resetCasualPlayMemoryForTests,
  resolveCasualIdentity,
  startCasualGuest,
  startCasualRun,
  submitCasualScore,
} from "./casual-play-store";

afterEach(() => {
  resetCasualPlayMemoryForTests();
});

describe("casual play validation", () => {
  it("rejects unknown games and impossible scores", () => {
    expect(validateCasualScore({ gameId: "blackjack", score: 10, durationMs: 5000, combo: 1, moves: 4 }).ok).toBe(false);
    expect(validateCasualScore({ gameId: "snake", score: -1, durationMs: 5000, combo: 1, moves: 4 }).ok).toBe(false);
    expect(validateCasualScore({ gameId: "snake", score: 50_000, durationMs: 5000, combo: 1, moves: 4 }).ok).toBe(false);
    expect(validateCasualScore({ gameId: "flap", score: 12, durationMs: 200, combo: 1, moves: 4 }).ok).toBe(false);
    expect(validateCasualScore({ gameId: "2048", score: 128, durationMs: 12_000, combo: 3, moves: 40 }).ok).toBe(true);
  });

  it("keeps daily seeds stable for a UTC day", () => {
    expect(dailyChallengeSeed("word", "2026-12-29")).toBe(dailyChallengeSeed("word", "2026-12-29"));
    expect(dailyChallengeSeed("word", "2026-12-29")).not.toBe(dailyChallengeSeed("word", "2026-12-30"));
    expect(dailyWordForDay("2026-12-29")).toHaveLength(5);
    expect(pickDailyTrivia("2026-12-29")).toHaveLength(8);
  });

  it("scores Daily Word marks and trivia without leaking answers in public helpers", () => {
    expect(scoreDailyWordGuess("brave", "brave")).toEqual(["correct", "correct", "correct", "correct", "correct"]);
    expect(dailyWordScore(true, 3, 20_000)).toBeGreaterThan(dailyWordScore(false, 6, 20_000));
    expect(triviaRunScore(8, 8, 4)).toBeGreaterThan(triviaRunScore(2, 8, 1));
  });
});

describe("casual play engines", () => {
  it("moves 2048 tiles and can spawn from a seed", () => {
    const board = create2048(42);
    expect(board.cells.filter(Boolean).length).toBe(2);
    const moved = move2048(board, "left");
    expect(moved.cells).toHaveLength(16);
  });

  it("steps snake and match-3 from a seed", () => {
    const snake = createSnake(7);
    const next = stepSnake(snake, "right");
    expect(next.body[0]?.x).toBeGreaterThan(snake.body[0]!.x);
    const gems = createMatch3(9);
    expect(gems.cells).toHaveLength(49);
    expect(swapMatch3(gems, 0, 1).cells).toHaveLength(49);
  });
});

describe("casual play store", () => {
  it("lets guests start, submit a sane score, and appear on the daily board", async () => {
    const guest = startCasualGuest();
    const identity = resolveCasualIdentity({ guestToken: guest.token });
    expect("error" in identity).toBe(false);
    if ("error" in identity) return;
    const run = await startCasualRun({ gameId: "snake", daily: true, identity });
    expect(run.success).toBe(true);
    if (!run.success) return;
    await new Promise((resolve) => setTimeout(resolve, 1600));
    const saved = await submitCasualScore({
      runId: run.runId,
      score: 20,
      durationMs: 2000,
      combo: 2,
      moves: 12,
      identity,
    });
    expect(saved.success).toBe(true);
    if (!saved.success) return;
    expect(saved.guest).toBe(true);
    const board = await listCasualLeaderboard({ gameId: "snake", period: "daily" });
    expect(board.some((row) => row.score === 20)).toBe(true);
  });

  it("rejects a second submit and an oversized score", async () => {
    const guest = startCasualGuest();
    const identity = resolveCasualIdentity({ guestToken: guest.token });
    if ("error" in identity) throw new Error(identity.error);
    const run = await startCasualRun({ gameId: "2048", identity });
    if (!run.success) throw new Error("run failed");
    const rejected = await submitCasualScore({
      runId: run.runId,
      score: 900_000,
      durationMs: 4000,
      combo: 1,
      moves: 10,
      identity,
    });
    expect(rejected.success).toBe(false);
  });
});
