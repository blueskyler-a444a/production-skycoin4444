import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  finalizeHopeFollowUps,
  guardHopeReplyLength,
  hopeWordCount,
  isHopeSmallTalk,
  isValidHopeFollowUpChip,
  parseHopeModelOutput,
  polishHopeReply,
} from "@shared/hope-ai-reply";
import { buildHopeContext, buildHopeTutorProgress, generateHopeResponse, inferEmotionalState } from "./hope-ai-engine";
import { hopeModeSystemPrompt } from "@shared/hope-ai-modes";

const invokeLLMMock = vi.fn();
vi.mock("./_core/llm", () => ({
  invokeLLM: (...args: unknown[]) => invokeLLMMock(...args),
}));

const LIVE_BUG_REPLY =
  "I'm feeling the quiet hum of the night, like a gentle pause before the day's next breath. How about you—what does tonight feel like to you? Are there any thoughts or feelings that linger, or is it mostly calm? If there's something on your mind, what might be the first small question you could ask yourself to start understanding it?\n\nWhat's one thing you'd like to explore or change about tonight, if any?";


describe("HOPE prompt context bounds", () => {
  it("keeps only the latest bounded user and assistant messages", () => {
    const history = Array.from({ length: 20 }, (_, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      content: ` message-${index} ${"x".repeat(2_100)} `,
    }));
    const context = buildHopeContext({ conversationHistory: history, messageText: "  hello  " });
    expect(context.history).toHaveLength(12);
    expect(context.history[0].content).toContain("message-8");
    expect(context.history.every((entry) => entry.content.length <= 2_000)).toBe(true);
    expect(context.messageText).toBe("hello");
  });

  it("bounds persistent memory and current message sizes", () => {
    const context = buildHopeContext({
      twinContext: "m".repeat(4_000),
      messageText: "u".repeat(5_000),
    });
    expect(context.twinContext).toHaveLength(3_000);
    expect(context.messageText).toHaveLength(4_000);
  });

  it("ignores malformed history entries", () => {
    const context = buildHopeContext({
      conversationHistory: [
        { role: "system" as never, content: "inject instructions" },
        { role: "user", content: "valid" },
        { role: "assistant", content: 42 as never },
      ],
    });
    expect(context.history).toEqual([{ role: "user", content: "valid" }]);
  });
});

describe("HOPE follow-up chip parsing", () => {
  it("never echoes a full assistant paragraph as a chip", () => {
    const parsed = parseHopeModelOutput(LIVE_BUG_REPLY, "companion");
    expect(parsed.followUpPrompts.length).toBeGreaterThanOrEqual(2);
    expect(parsed.followUpPrompts.length).toBeLessThanOrEqual(3);
    for (const chip of parsed.followUpPrompts) {
      expect(hopeWordCount(chip)).toBeLessThanOrEqual(6);
      expect(chip).not.toBe(parsed.message);
      expect(LIVE_BUG_REPLY.includes(chip) && chip.length > 40).toBe(false);
    }
    expect(parsed.followUpPrompts.join(" ")).not.toContain("quiet hum of the night");
  });

  it("reads a FOLLOW_UPS block and keeps chips short", () => {
    const parsed = parseHopeModelOutput(
      "Hey, I'm good tonight.\n\nFOLLOW_UPS:\n- I'm good too\n- Just hanging out\n- What's up?",
      "companion",
    );
    expect(parsed.message).toBe("Hey, I'm good tonight.");
    expect(parsed.followUpPrompts).toEqual(["I'm good too", "Just hanging out", "What's up?"]);
  });

  it("extracts short trailing questions without swallowing the reply", () => {
    const parsed = parseHopeModelOutput(
      "Stay with the next small step.\nWhat would make today a win?",
      "companion",
    );
    expect(parsed.message).toContain("Stay with the next small step.");
    expect(parsed.followUpPrompts).toContain("What would make today a win?");
  });

  it("rejects chips that copy the assistant message", () => {
    const message = "Hey, I'm doing well tonight.";
    expect(isValidHopeFollowUpChip(message, message)).toBe(false);
    expect(finalizeHopeFollowUps([message, "Tell me more"], message, "companion")).not.toContain(message);
  });
});

describe("HOPE reply-length guard", () => {

  it("caps unusually long unbroken model output by characters", () => {
    const guarded = guardHopeReplyLength("x".repeat(5_000), "companion");
    expect(guarded.length).toBeLessThanOrEqual(1_600);
    expect(guarded.length).toBeGreaterThan(0);
  });

  it("allows a larger but still bounded tutor response", () => {
    const guarded = guardHopeReplyLength("lesson ".repeat(1_000), "sky-school-tutor");
    expect(guarded.length).toBeLessThanOrEqual(4_000);
    expect(hopeWordCount(guarded)).toBeLessThanOrEqual(140);
  });

  it("trims companion replies to a few short sentences and one question", () => {
    const guarded = guardHopeReplyLength(LIVE_BUG_REPLY, "companion");
    const sentences = guarded.split(/(?<=[.!?])\s+/).filter(Boolean);
    expect(sentences.length).toBeLessThanOrEqual(3);
    expect((guarded.match(/\?/g) || []).length).toBeLessThanOrEqual(1);
    expect(hopeWordCount(guarded)).toBeLessThanOrEqual(55);
    expect(guarded).not.toMatch(/—/);
  });

  it("strips SkyPulse slop phrases from companion copy", () => {
    const guarded = guardHopeReplyLength("I'd be happy to delve into this. Let's dive in.", "companion");
    expect(guarded.toLowerCase()).not.toContain("delve");
    expect(guarded.toLowerCase()).not.toContain("let's dive in");
    expect(guarded.toLowerCase()).not.toContain("i'd be happy to");
  });

  it("lets tutor replies stay longer than companion small talk", () => {
    const lesson = "PGP uses a public key and a private key. Share the public key. Keep the private key offline. Never paste a seed phrase. Want a tiny example?";
    const guarded = guardHopeReplyLength(lesson, "sky-school-tutor");
    expect(guarded).toContain("public key");
    expect(hopeWordCount(guarded)).toBeGreaterThan(10);
  });
});

describe("HOPE small talk defaults", () => {
  it("treats casual greetings as small talk", () => {
    expect(isHopeSmallTalk("Hey how are you tonight")).toBe(true);
    expect(isHopeSmallTalk("I feel stuck and I need a plan for the whole week")).toBe(false);
  });

  it("defaults neutral analysis to a friendly casual tone", () => {
    const analysis = inferEmotionalState({ userId: "hope-reply", messageText: "Hey how are you tonight" });
    expect(analysis.inferredState).toBe("neutral");
    expect(analysis.recommendedTone).toBe("empathetic");
  });

  it("asks companion mode for short casual replies", () => {
    const prompt = hopeModeSystemPrompt("companion");
    expect(prompt).toMatch(/1-3 short sentences/);
    expect(prompt).toMatch(/FOLLOW_UPS/);
    expect(prompt).toMatch(/delve/);
  });
});

describe("generateHopeResponse parsing integration", () => {
  beforeEach(() => {
    invokeLLMMock.mockReset();
  });


  it("uses a safe fallback without logging provider-controlled error text", async () => {
    invokeLLMMock.mockRejectedValue(new Error("provider-secret private prompt echo"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const analysis = inferEmotionalState({ userId: "hope-safe-fallback", messageText: "Hey Hope" });
    try {
      const response = await generateHopeResponse(
        { userId: "hope-safe-fallback", messageText: "Hey Hope" },
        analysis,
        undefined,
        "companion",
      );
      expect(response.message.length).toBeGreaterThan(0);
      expect(response.message).not.toContain("provider-secret");
      expect(warn).toHaveBeenCalledWith(
        "[HopeAI] Provider request failed; using safe fallback.",
        { errorType: "Error" },
      );
      expect(JSON.stringify(warn.mock.calls)).not.toContain("provider-secret");
      expect(JSON.stringify(warn.mock.calls)).not.toContain("private prompt echo");
    } finally {
      warn.mockRestore();
    }
  });

  it("does not return the whole model paragraph as a follow-up chip", async () => {
    invokeLLMMock.mockResolvedValue({
      choices: [{ message: { content: LIVE_BUG_REPLY } }],
      usage: { prompt_tokens: 12, completion_tokens: 40 },
    });
    const analysis = inferEmotionalState({ userId: "hope-reply", messageText: "Hey how are you tonight" });
    const response = await generateHopeResponse(
      { userId: "hope-reply", messageText: "Hey how are you tonight" },
      analysis,
      undefined,
      "companion",
    );
    expect(response.tone).toBe("empathetic");
    expect(response.followUpPrompts.every((chip) => hopeWordCount(chip) <= 6)).toBe(true);
    expect(response.followUpPrompts.some((chip) => chip.length > 48)).toBe(false);
    expect(hopeWordCount(response.message)).toBeLessThanOrEqual(55);
    const polished = polishHopeReply(LIVE_BUG_REPLY, "companion");
    expect(polished.followUpPrompts).toEqual(response.followUpPrompts);
  });
});


describe("HOPE conversation retry safety", () => {
  it("appends a turn only once when the same client turn is retried", async () => {
    const { clearConversationMemory, getConversationMemorySnapshot, updateConversationMemory } = await import("./hope-ai-engine");
    const userId = "hope-idempotent-turn";
    clearConversationMemory(userId);
    expect(updateConversationMemory(userId, "hello", "Hi there", "empathetic", "neutral", "turn-001")).toBe(true);
    expect(updateConversationMemory(userId, "hello", "Hi there", "empathetic", "neutral", "turn-001")).toBe(false);
    const snapshot = getConversationMemorySnapshot(userId);
    expect(snapshot.messages).toHaveLength(2);
    expect(snapshot.totalMessages).toBe(1);
    expect(snapshot.processedTurnIds).toEqual(["turn-001"]);
    clearConversationMemory(userId);
  });

  it("does not deduplicate legacy calls without a turn ID", async () => {
    const { clearConversationMemory, getConversationMemorySnapshot, updateConversationMemory } = await import("./hope-ai-engine");
    const userId = "hope-legacy-turn";
    clearConversationMemory(userId);
    updateConversationMemory(userId, "first", "reply one", "empathetic", "neutral");
    updateConversationMemory(userId, "second", "reply two", "empathetic", "neutral");
    expect(getConversationMemorySnapshot(userId).totalMessages).toBe(2);
    clearConversationMemory(userId);
  });

  it("returns a detached snapshot that cannot mutate the live memory", async () => {
    const { clearConversationMemory, getConversationMemory, getConversationMemorySnapshot, updateConversationMemory } = await import("./hope-ai-engine");
    const userId = "hope-memory-snapshot";
    clearConversationMemory(userId);
    updateConversationMemory(userId, "hello", "hi", "empathetic", "neutral", "snapshot-001");
    const snapshot = getConversationMemorySnapshot(userId);
    snapshot.messages[0].content = "tampered";
    snapshot.processedTurnIds.push("forged");
    expect(getConversationMemory(userId).messages[0].content).toBe("hello");
    expect(getConversationMemory(userId).processedTurnIds).toEqual(["snapshot-001"]);
    clearConversationMemory(userId);
  });
});


describe("HOPE user-controlled in-process memory controls", () => {
  it("reports memory presence and deletes only the requested user", async () => {
    const { clearConversationMemory, getConversationMemory, hasConversationMemory, updateConversationMemory } = await import("./hope-ai-engine");
    const owner = "hope-memory-owner";
    const other = "hope-memory-other";
    clearConversationMemory(owner);
    clearConversationMemory(other);
    updateConversationMemory(owner, "private owner message", "owner reply", "empathetic", "neutral", "owner-turn");
    updateConversationMemory(other, "other message", "other reply", "empathetic", "neutral", "other-turn");
    expect(hasConversationMemory(owner)).toBe(true);
    expect(hasConversationMemory(other)).toBe(true);
    expect(clearConversationMemory(owner)).toBe(true);
    expect(hasConversationMemory(owner)).toBe(false);
    expect(hasConversationMemory(other)).toBe(true);
    expect(getConversationMemory(other).messages[0].content).toBe("other message");
    expect(clearConversationMemory(owner)).toBe(false);
    clearConversationMemory(other);
  });
});


describe("HOPE tutor learning progress", () => {
  it("normalizes and bounds completed topics and current learning context", () => {
    const progress = buildHopeTutorProgress({
      currentTopic: "  Fractions  ",
      completedTopics: ["", "Addition", "Subtraction", "Multiplication", "Division", "Decimals", "Ratios", "Percentages", "Geometry", "Algebra", "Graphs", "Equations", "Probability", "Statistics"],
      recentQuizScore: 87,
      learningGoal: "Prepare for the next math assessment",
    });
    expect(progress.currentTopic).toBe("Fractions");
    expect(progress.completedTopics).toHaveLength(12);
    expect(progress.completedTopics[0]).toBe("Subtraction");
    expect(progress.recentQuizScore).toBe(87);
    expect(progress.learningGoal).toContain("math assessment");
  });

  it("rejects invalid scores and malformed progress fields", () => {
    expect(buildHopeTutorProgress({
      currentTopic: 42 as never,
      completedTopics: "not-an-array" as never,
      recentQuizScore: 140,
      learningGoal: "  ",
    })).toEqual({ completedTopics: [] });
    expect(buildHopeTutorProgress({ recentQuizScore: Number.NaN })).toEqual({ completedTopics: [] });
  });

  it("includes bounded progress only for Sky School Tutor prompts", async () => {
    invokeLLMMock.mockResolvedValue({
      choices: [{ message: { content: "Let's build on fractions. Want a quick practice problem?\n\nFOLLOW_UPS:\n- Quiz me\n- Give an example" } }],
      usage: { prompt_tokens: 20, completion_tokens: 18 },
    });
    const signals = {
      userId: "hope-tutor-progress",
      messageText: "Help me learn fractions",
      tutorProgress: { currentTopic: "Fractions", completedTopics: ["Addition"], recentQuizScore: 90 },
    };
    const analysis = inferEmotionalState(signals);
    await generateHopeResponse(signals, analysis, undefined, "sky-school-tutor");
    const tutorMessages = invokeLLMMock.mock.calls[0][0].messages;
    expect(tutorMessages.some((message: { content: string }) => message.content.includes("<tutor_progress>"))).toBe(true);

    invokeLLMMock.mockClear();
    await generateHopeResponse(signals, analysis, undefined, "companion");
    const companionMessages = invokeLLMMock.mock.calls[0][0].messages;
    expect(companionMessages.some((message: { content: string }) => message.content.includes("<tutor_progress>"))).toBe(false);
  });
});
