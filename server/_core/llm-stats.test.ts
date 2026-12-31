import { afterEach, describe, expect, it } from "vitest";
import {
  getLlmRuntimeStats,
  recordLlmUsage,
  resetLlmStatsForTests,
} from "./llm-stats";

const config = {
  configured: true,
  model: "test-model",
  requestedModel: "test-model",
  remappedFrom: null,
  providerHost: "provider.invalid",
  keySource: "test",
};

describe("LLM aggregate token usage", () => {
  afterEach(() => resetLlmStatsForTests());

  it("aggregates prompt, completion, and total tokens without storing request content", () => {
    recordLlmUsage({ prompt_tokens: 10, completion_tokens: 4, total_tokens: 14 });
    recordLlmUsage({ prompt_tokens: 7, completion_tokens: 3, total_tokens: 10 });

    const stats = getLlmRuntimeStats(config);
    expect(stats.promptTokenTotal).toBe(17);
    expect(stats.completionTokenTotal).toBe(7);
    expect(stats.totalTokenTotal).toBe(24);
    expect(stats.usageRecordCount).toBe(2);
    expect(JSON.stringify(stats)).not.toContain("prompt text");
  });

  it("ignores invalid or unsafe usage counters", () => {
    recordLlmUsage({ prompt_tokens: -1, completion_tokens: 2, total_tokens: 1 });
    recordLlmUsage({ prompt_tokens: Number.MAX_SAFE_INTEGER + 1, completion_tokens: 2, total_tokens: 1 });

    const stats = getLlmRuntimeStats(config);
    expect(stats.promptTokenTotal).toBe(0);
    expect(stats.completionTokenTotal).toBe(0);
    expect(stats.totalTokenTotal).toBe(0);
    expect(stats.usageRecordCount).toBe(0);
  });

  it("rejects a usage record that would overflow cumulative safe-integer totals", () => {
    expect(recordLlmUsage({
      prompt_tokens: Number.MAX_SAFE_INTEGER,
      completion_tokens: 0,
      total_tokens: Number.MAX_SAFE_INTEGER,
    })).toBe(true);

    expect(recordLlmUsage({ prompt_tokens: 1, completion_tokens: 0, total_tokens: 1 })).toBe(false);

    const stats = getLlmRuntimeStats(config);
    expect(stats.promptTokenTotal).toBe(Number.MAX_SAFE_INTEGER);
    expect(stats.completionTokenTotal).toBe(0);
    expect(stats.totalTokenTotal).toBe(Number.MAX_SAFE_INTEGER);
    expect(stats.usageRecordCount).toBe(1);
  });

  it("resets aggregate usage counters", () => {
    recordLlmUsage({ prompt_tokens: 2, completion_tokens: 1, total_tokens: 3 });
    resetLlmStatsForTests();
    const stats = getLlmRuntimeStats(config);
    expect(stats.totalTokenTotal).toBe(0);
    expect(stats.usageRecordCount).toBe(0);
  });
});
