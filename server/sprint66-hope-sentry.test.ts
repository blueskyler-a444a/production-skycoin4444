import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeCampaignImpact } from "@shared/charity-impact";
import { scoreSkySchoolQuiz } from "@shared/school-quiz";
import {
  escapeHtmlAttribute,
  parseSentryDsn,
  scrubSentryEvent,
  scrubSentryValue,
  SENTRY_REDACTED,
} from "@shared/sentry";
import {
  AVAILABLE_TONES,
  clearConversationMemory,
  EMOTIONAL_STATES,
  generateHopeResponse,
  getConversationMemory,
  HOPE_AI_VERSION,
  inferEmotionalState,
  quickSentimentScore,
  shouldAutoSwitchTone,
  updateConversationMemory,
  type EmotionalState,
  type ToneMode,
} from "./hope-ai-engine";

const invokeLLMMock = vi.fn();
vi.mock("./_core/llm", () => ({
  invokeLLM: (...args: unknown[]) => invokeLLMMock(...args),
}));

describe("HOPE AI memory, fallback, timeout, and prompt safety", () => {
  beforeEach(() => {
    invokeLLMMock.mockReset();
    clearConversationMemory("sprint66-hope");
  });

  it("exposes a stable version and complete tone/state catalogs", () => {
    expect(HOPE_AI_VERSION).toBe("2.0.0");
    expect(AVAILABLE_TONES).toHaveLength(12);
    expect(EMOTIONAL_STATES).toContain("neutral");
    expect(new Set(AVAILABLE_TONES).size).toBe(AVAILABLE_TONES.length);
  });

  it("stores conversation memory and caps it at 40 messages", () => {
    for (let i = 0; i < 25; i += 1) {
      updateConversationMemory("sprint66-hope", `user-${i}`, `hope-${i}`, "mentor", "focused");
    }
    const memory = getConversationMemory("sprint66-hope");
    expect(memory.totalMessages).toBe(25);
    expect(memory.messages).toHaveLength(40);
    expect(memory.messages[0]?.content).toBe("user-5");
    expect(memory.toneHistory).toHaveLength(25);
  });

  it("records a breakthrough when state shifts from negative to positive", () => {
    updateConversationMemory("sprint66-hope", "stuck", "I hear you", "empathetic", "sad");
    updateConversationMemory("sprint66-hope", "maybe", "next step", "mentor", "sad");
    updateConversationMemory("sprint66-hope", "ok", "good", "mentor", "sad");
    updateConversationMemory("sprint66-hope", "ready", "go", "hype", "inspired");
    const memory = getConversationMemory("sprint66-hope");
    expect(memory.breakthroughMoments.length).toBeGreaterThan(0);
    expect(memory.breakthroughMoments[0]).toMatch(/sad to inspired/);
  });

  it("clears conversation memory for a user", () => {
    updateConversationMemory("sprint66-hope", "hello", "hi", "mentor", "neutral");
    clearConversationMemory("sprint66-hope");
    expect(getConversationMemory("sprint66-hope").messages).toEqual([]);
  });

  it("falls back when the LLM hangs past the mocked rejection", async () => {
    invokeLLMMock.mockRejectedValue(new Error("LLM timeout"));
    const analysis = inferEmotionalState({ userId: "sprint66-hope", messageText: "hello" });
    const response = await generateHopeResponse({ userId: "sprint66-hope", messageText: "hello" }, analysis, "clinical");
    expect(response.tone).toBe("clinical");
    expect(response.message).toMatch(/Signal received/);
    expect(response.followUpPrompts.length).toBeGreaterThan(0);
  });

  it("does not include private-key material in the generated system prompt path", async () => {
    invokeLLMMock.mockResolvedValue({
      choices: [{ message: { content: "Stay with the next step.\nWhat is one small win?" } }],
    });
    const analysis = inferEmotionalState({ userId: "sprint66-hope", messageText: "I feel stuck" });
    await generateHopeResponse(
      {
        userId: "sprint66-hope",
        messageText: "I feel stuck",
        conversationHistory: [{ role: "user", content: "earlier" }],
      },
      analysis,
      "mentor",
    );
    const payload = invokeLLMMock.mock.calls[0]?.[0] as { messages: Array<{ content: string }> };
    const joined = payload.messages.map((message) => message.content).join("\n");
    expect(joined).toMatch(/HOPE AI CORE RULES/);
    expect(joined).toMatch(/God First/);
    expect(joined).not.toMatch(/BEGIN PGP PRIVATE KEY|mnemonic|JWT_SECRET/i);
  });

  it.each(AVAILABLE_TONES)("returns a non-empty fallback for tone %s", async (tone) => {
    invokeLLMMock.mockRejectedValue(new Error("provider unavailable"));
    const analysis = inferEmotionalState({ userId: "sprint66-hope", messageText: "hello" });
    const response = await generateHopeResponse({ userId: "sprint66-hope", messageText: "hello" }, analysis, tone);
    expect(response.tone).toBe(tone);
    expect(response.message.length).toBeGreaterThan(20);
  });

  it.each(EMOTIONAL_STATES)("keeps inferred analysis inside known catalogs for last state %s", (state) => {
    const analysis = inferEmotionalState({ userId: "sprint66-hope", lastEmotionalState: state });
    expect(EMOTIONAL_STATES).toContain(analysis.inferredState);
    expect(AVAILABLE_TONES).toContain(analysis.recommendedTone);
    expect(analysis.confidence).toBeGreaterThanOrEqual(0);
    expect(analysis.confidence).toBeLessThanOrEqual(1);
  });

  it("switches away from unhinged after a long streak and from hype when energy is low", () => {
    const analysis = inferEmotionalState({ userId: "sprint66-hope" });
    expect(shouldAutoSwitchTone("unhinged", analysis, 6)).toMatchObject({ shouldSwitch: true, newTone: "raw" });
    analysis.energyLevel = 2;
    expect(shouldAutoSwitchTone("hype", analysis, 1)).toMatchObject({ shouldSwitch: true, newTone: "empathetic" });
    analysis.urgencyLevel = 9;
    expect(shouldAutoSwitchTone("mentor", analysis, 1)).toMatchObject({ shouldSwitch: true, newTone: "empathetic" });
  });

  it.each([
    ["I am grateful and ready to build", true],
    ["I want to quit and give up", false],
    ["plain status", null],
  ] as const)("scores sentiment direction for %#", (text, positive) => {
    const score = quickSentimentScore(text);
    if (positive === true) expect(score).toBeGreaterThan(0);
    else if (positive === false) expect(score).toBeLessThan(0);
    else expect(score).toBe(0);
  });
});

describe("Sky School and charity invariants", () => {
  it.each([
    { total: 20, correct: 14, passed: true },
    { total: 20, correct: 13, passed: false },
    { total: 7, correct: 5, passed: true },
    { total: 7, correct: 4, passed: false },
    { total: 3, correct: 2, passed: false },
    { total: 3, correct: 3, passed: true },
    { total: 1, correct: 1, passed: true },
    { total: 1, correct: 0, passed: false },
  ])("applies the 70% pass mark for $correct/$total", ({ total, correct, passed }) => {
    const answers = Array.from({ length: total }, (_, index) => (index < correct ? 1 : 0));
    const keys = Array.from({ length: total }, () => 1);
    const result = scoreSkySchoolQuiz(answers, keys);
    expect(result.score).toBe(correct);
    expect(result.passed).toBe(passed);
    expect(result.percent).toBe(Math.round((correct / total) * 100));
  });

  it("treats null donations as zero and undefined donations as NaN", () => {
    expect(computeCampaignImpact([null, "10"], 20)).toEqual({
      totalDonors: 2,
      totalRaised: 10,
      goal: 20,
      percentComplete: 50,
    });
    const undefinedImpact = computeCampaignImpact([undefined, "10"], 20);
    expect(undefinedImpact.totalDonors).toBe(2);
    expect(Number.isNaN(undefinedImpact.totalRaised)).toBe(true);
  });

  it("caps over-funded campaigns at 100 percent", () => {
    expect(computeCampaignImpact([5, 5, 5, 5], 10)).toEqual({
      totalDonors: 4,
      totalRaised: 20,
      goal: 10,
      percentComplete: 100,
    });
  });
});

describe("Sentry PII scrubbing edge cases", () => {
  it.each([
    ["sessionId", "abc"],
    ["userEmail", "a@example.com"],
    ["refreshToken", "xyz"],
    ["privateKey", "secret"],
    ["csrfToken", "token"],
    ["apiKey", "key"],
    ["pgpSignature", "sig"],
  ] as const)("redacts fragment key %s", (key) => {
    expect(scrubSentryValue("visible", key)).toBe(SENTRY_REDACTED);
  });

  it("redacts emails longer than 320 characters only when the whole string is within the limit", () => {
    const short = "reach me at person@example.com please";
    expect(String(scrubSentryValue(short))).toContain(SENTRY_REDACTED);
    const long = `${"a".repeat(330)}@example.com`;
    expect(scrubSentryValue(long)).toBe(long);
  });

  it("redacts bearer tokens regardless of surrounding text", () => {
    expect(scrubSentryValue("Authorization Bearer abc.def.ghi")).toBe(SENTRY_REDACTED);
  });

  it("keeps numbers, booleans, and nulls", () => {
    expect(scrubSentryValue(12)).toBe(12);
    expect(scrubSentryValue(false)).toBe(false);
    expect(scrubSentryValue(null)).toBeNull();
  });

  it("scrubs nested event extras without dropping request path", () => {
    const event = scrubSentryEvent({
      request: { url: "/api/health", headers: { cookie: "sid=1", "user-agent": "vitest" } },
      extra: { password: "x", campaignId: 4 },
      user: { email: "person@example.com", id: "66" },
    }) as any;
    expect(event.request.url).toBe("/api/health");
    expect(event.request.headers.cookie).toBe(SENTRY_REDACTED);
    expect(event.extra.password).toBe(SENTRY_REDACTED);
    expect(event.extra.campaignId).toBe(4);
    expect(event.user.email).toBe(SENTRY_REDACTED);
    expect(event.user.id).toBe("66");
  });

  it("escapes HTML in runtime DSN attributes", () => {
    expect(escapeHtmlAttribute('<script>"x"')).toBe("&lt;script&gt;&quot;x&quot;");
    expect(parseSentryDsn("https://publickey99@sentry.example.com/1")?.projectId).toBe("1");
  });
});
