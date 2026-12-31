import { afterEach, describe, expect, it } from "vitest";
import {
  getLlmRuntimeStats,
  recordLlmFailure,
  recordLlmFallback,
  recordLlmRetry,
  recordLlmRequestStart,
  recordLlmRequestEnd,
  recordLlmSuccess,
  resetLlmStatsForTests,
} from "./llm-stats";

const config = {
  configured: true,
  model: "llama-3.1-8b-instant",
  requestedModel: "llama-3.1-8b-instant",
  remappedFrom: null,
  providerHost: "api.groq.com",
  keySource: "environment",
};

describe("LLM runtime latency telemetry", () => {
  afterEach(() => resetLlmStatsForTests());
  it("tracks the last and average latency across successes and failures", () => {
    recordLlmSuccess(100);
    recordLlmFailure(503, 300);
    recordLlmRetry();
    recordLlmRetry();
    const stats = getLlmRuntimeStats(config);
    expect(stats.successCount).toBe(1);
    expect(stats.failureCount).toBe(1);
    expect(stats.lastLatencyMs).toBe(300);
    expect(stats.averageLatencyMs).toBe(200);
    expect(stats.latencySampleCount).toBe(2);
    expect(stats.lastFailureStatus).toBe(503);
    expect(stats.retryCount).toBe(2);
  });
  it("ignores invalid latency samples instead of corrupting the averages", () => {
    recordLlmSuccess(-1);
    recordLlmFailure(null, Number.NaN);
    const stats = getLlmRuntimeStats(config);
    expect(stats.lastLatencyMs).toBeNull();
    expect(stats.averageLatencyMs).toBeNull();
    expect(stats.latencySampleCount).toBe(0);
    expect(stats.retryCount).toBe(0);
  });
  it("preserves fallback counters independently of provider latency samples", () => {
    recordLlmSuccess(50);
    recordLlmFallback();
    const stats = getLlmRuntimeStats(config);
    expect(stats.fallbackCount).toBe(1);
    expect(stats.fallbackRate).toBe(0.5);
    expect(stats.latencySampleCount).toBe(1);
  });

  it("tracks active requests and never decrements below zero", () => {
    recordLlmRequestStart();
    recordLlmRequestStart();
    expect(getLlmRuntimeStats(config).activeRequestCount).toBe(2);
    recordLlmRequestEnd();
    recordLlmRequestEnd();
    recordLlmRequestEnd();
    expect(getLlmRuntimeStats(config).activeRequestCount).toBe(0);
  });

  it("resets latency and request counters for isolated tests", () => {
    recordLlmSuccess(25);
    resetLlmStatsForTests();
    const stats = getLlmRuntimeStats(config);
    expect(stats.successCount).toBe(0);
    expect(stats.lastLatencyMs).toBeNull();
    expect(stats.averageLatencyMs).toBeNull();
    expect(stats.latencySampleCount).toBe(0);
  });
});
