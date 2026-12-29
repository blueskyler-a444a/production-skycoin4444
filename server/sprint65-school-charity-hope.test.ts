import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeCampaignImpact, EMPTY_CAMPAIGN_IMPACT } from "@shared/charity-impact";
import { scoreSkySchoolQuiz } from "@shared/school-quiz";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import {
  inferEmotionalState,
  quickSentimentScore,
  shouldAutoSwitchTone,
  type EmotionalState,
  type ToneMode,
} from "./hope-ai-engine";

const invokeLLMMock = vi.fn();
vi.mock("./_core/llm", () => ({
  invokeLLM: (...args: unknown[]) => invokeLLMMock(...args),
}));

function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 65,
      openId: "sprint65-user",
      email: "sprint65@example.com",
      name: "Sprint 65 User",
      loginMethod: "pgp",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const quizCases: Array<{ answers: number[]; correct: number[]; score: number; percent: number; passed: boolean }> = [];
for (let total = 1; total <= 10; total += 1) {
  for (let correctCount = 0; correctCount <= total; correctCount += 1) {
    const answers = Array.from({ length: total }, (_, index) => (index < correctCount ? 1 : 0));
    const correct = Array.from({ length: total }, () => 1);
    const percent = Math.round((correctCount / total) * 100);
    quizCases.push({
      answers,
      correct,
      score: correctCount,
      percent,
      passed: percent >= 70,
    });
  }
}

const impactCases = [
  { amounts: [], goal: 100, totalRaised: 0, percentComplete: 0, totalDonors: 0 },
  { amounts: [10], goal: 100, totalRaised: 10, percentComplete: 10, totalDonors: 1 },
  { amounts: [25, 25], goal: 100, totalRaised: 50, percentComplete: 50, totalDonors: 2 },
  { amounts: [70], goal: 100, totalRaised: 70, percentComplete: 70, totalDonors: 1 },
  { amounts: [100], goal: 100, totalRaised: 100, percentComplete: 100, totalDonors: 1 },
  { amounts: [150], goal: 100, totalRaised: 150, percentComplete: 100, totalDonors: 1 },
  { amounts: [1, 1, 1], goal: 3, totalRaised: 3, percentComplete: 100, totalDonors: 3 },
  { amounts: [10, 20, 30], goal: 80, totalRaised: 60, percentComplete: 75, totalDonors: 3 },
  { amounts: ["12.5", "12.5"], goal: "50", totalRaised: 25, percentComplete: 50, totalDonors: 2 },
  { amounts: [5], goal: 0, totalRaised: 5, percentComplete: 0, totalDonors: 1 },
  { amounts: [5], goal: -10, totalRaised: 5, percentComplete: 0, totalDonors: 1 },
  { amounts: [33], goal: 100, totalRaised: 33, percentComplete: 33, totalDonors: 1 },
  { amounts: [2, 2, 2], goal: 9, totalRaised: 6, percentComplete: 67, totalDonors: 3 },
  { amounts: [7, 7], goal: 20, totalRaised: 14, percentComplete: 70, totalDonors: 2 },
  { amounts: [0, 0], goal: 10, totalRaised: 0, percentComplete: 0, totalDonors: 2 },
  { amounts: [40, 40, 40], goal: 100, totalRaised: 120, percentComplete: 100, totalDonors: 3 },
];

describe("Sky School quiz scoring", () => {
  it.each(quizCases)("scores $score/$correct.length as $percent% passed=$passed", ({ answers, correct, score, percent, passed }) => {
    expect(scoreSkySchoolQuiz(answers, correct)).toEqual({ score, percent, passed });
  });

  it("returns zero when there are no correct-answer keys", () => {
    expect(scoreSkySchoolQuiz([1, 0], [])).toEqual({ score: 0, percent: 0, passed: false });
  });

  it("does not count extra answers beyond the key length as correct", () => {
    expect(scoreSkySchoolQuiz([1, 1, 1], [1, 1])).toEqual({ score: 2, percent: 100, passed: true });
  });

  it("treats 69% as a fail and 70% as a pass", () => {
    expect(scoreSkySchoolQuiz([...Array(9).fill(1), 0, 0, 0, 0], Array(13).fill(1))).toEqual({
      score: 9,
      percent: 69,
      passed: false,
    });
    expect(scoreSkySchoolQuiz(Array(7).fill(1), Array(10).fill(1))).toEqual({ score: 7, percent: 70, passed: true });
  });
});

describe("charity impact math", () => {
  it.each(impactCases)("computes raised $totalRaised of $goal as $percentComplete%", (row) => {
    expect(computeCampaignImpact(row.amounts, row.goal)).toEqual({
      totalDonors: row.totalDonors,
      totalRaised: row.totalRaised,
      goal: Number(row.goal),
      percentComplete: row.percentComplete,
    });
  });

  it("returns the empty impact contract when a campaign is missing", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.charity.impact({ campaignId: 9_999_999 })).resolves.toEqual(EMPTY_CAMPAIGN_IMPACT);
  });
});

describe("HOPE AI inference, sentiment, fallback, and guardrails", () => {
  beforeEach(() => {
    invokeLLMMock.mockReset();
  });

  it.each([
    [{ typingWpm: 90, pausePatternMs: 100, recentMessageSentiments: [0.8] }, "excited"],
    [{ typingWpm: 10, idleTimeMs: 11 * 60_000, timeOfDay: 2 }, "tired"],
    [{ backspaceRate: 20, recentMessageSentiments: [-0.8] }, "frustrated"],
    [{ pausePatternMs: 2500, idleTimeMs: 11 * 60_000, platformEngagementScore: 10 }, "lost"],
    [{ typingWpm: 90, scrollVelocityPx: 2500, recentTradeCount: 6 }, "anxious"],
    [{ typingWpm: 60, scrollVelocityPx: 50, sessionDurationMs: 130 * 60_000 }, "focused"],
    [{ platformEngagementScore: 90, backspaceRate: 1 }, "confident"],
    [{ scrollDepthPct: 90, recentPostCount: 12, recentMessageSentiments: [0.7], sessionDurationMs: 130 * 60_000 }, "inspired"],
    [{ typingWpm: 10, pausePatternMs: 2500, recentMessageSentiments: [-0.8] }, "sad"],
  ] as const)("infers the expected state from combined signals %#", (signals, expected) => {
    const analysis = inferEmotionalState({ userId: "65", ...signals });
    expect(analysis.inferredState).toBe(expected);
    expect(analysis.confidence).toBeGreaterThan(0);
    expect(analysis.recommendedTone).toBeTruthy();
  });

  it("stays neutral when no strong signals are present", () => {
    const analysis = inferEmotionalState({ userId: "65" });
    expect(analysis.inferredState).toBe("neutral");
    expect(analysis.recommendedTone).toBe("empathetic");
  });

  it("keeps morning calm cues below the neutral baseline", () => {
    const analysis = inferEmotionalState({ userId: "65", timeOfDay: 7, scrollVelocityPx: 40 });
    expect(analysis.inferredState).toBe("neutral");
  });

  it.each([
    ["I love this amazing win", 0.3],
    ["this is awful and I want to quit", -0.2],
    ["plain status update", 0],
    ["love great amazing excited happy yes win good awesome fire", 1],
    ["hate awful terrible sad angry no fail bad broken stuck", -1],
  ] as const)("scores sentiment for %#", (text, expected) => {
    expect(quickSentimentScore(text)).toBeCloseTo(expected, 5);
  });

  it("switches to empathetic mode when urgency is high", () => {
    const analysis = inferEmotionalState({ userId: "65", typingWpm: 10 });
    analysis.urgencyLevel = 8;
    expect(shouldAutoSwitchTone("hype", analysis, 1)).toMatchObject({
      shouldSwitch: true,
      newTone: "empathetic",
    });
  });

  it("publishes an AI disclosure without claiming professional advice", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.hopeAI.disclosure()).resolves.toMatchObject({
      isAI: true,
    });
    const disclosure = await caller.hopeAI.disclosure();
    expect(disclosure.dataUsed).toMatch(/No private keys or financial credentials/);
    expect(disclosure.controls).toMatch(/not professional advice/);
  });

  it("rejects empty chat messages", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.hopeAI.chat({ messageText: "   " })).rejects.toBeTruthy();
  });

  it("falls back to a tone-specific message when the LLM fails", async () => {
    invokeLLMMock.mockRejectedValue(new Error("provider unavailable"));
    const { generateHopeResponse, inferEmotionalState: infer } = await import("./hope-ai-engine");
    const analysis = infer({ userId: "65", messageText: "hello" });
    const tones: ToneMode[] = [
      "empathetic",
      "hype",
      "mentor",
      "savage",
      "poetic",
      "clinical",
      "playful",
      "spiritual",
      "strategic",
      "raw",
      "visionary",
      "unhinged",
    ];
    for (const tone of tones) {
      const response = await generateHopeResponse({ userId: "65", messageText: "hello" }, analysis, tone);
      expect(response.tone).toBe(tone);
      expect(response.message.length).toBeGreaterThan(10);
      expect(response.followUpPrompts.length).toBeGreaterThan(0);
    }
  });

  it("returns model text when the LLM succeeds", async () => {
    invokeLLMMock.mockResolvedValue({
      choices: [{ message: { content: "Stay with the next small step.\nWhat would make today a win?" } }],
    });
    const { generateHopeResponse, inferEmotionalState: infer } = await import("./hope-ai-engine");
    const analysis = infer({ userId: "65", messageText: "I feel stuck" });
    const response = await generateHopeResponse({ userId: "65", messageText: "I feel stuck" }, analysis, "mentor");
    expect(response.message).toContain("Stay with the next small step.");
    expect(response.followUpPrompts).toContain("What would make today a win?");
  });

  it.each(["calm", "focused", "anxious", "sad", "tired"] as EmotionalState[])(
    "keeps inferred %s inside the known state set",
    (state) => {
      const preferred = inferEmotionalState({ userId: "65", lastEmotionalState: state });
      expect(["calm", "focused", "anxious", "excited", "frustrated", "sad", "confident", "lost", "inspired", "tired", "neutral"]).toContain(
        preferred.inferredState,
      );
    },
  );
});
