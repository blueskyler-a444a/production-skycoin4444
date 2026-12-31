import { afterEach, describe, expect, it, vi } from "vitest";
import { resetLlmStatsForTests } from "./llm-stats";

describe("LLM_MODEL forwarding", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    resetLlmStatsForTests();
    delete process.env.LLM_MODEL;
    delete process.env.BUILT_IN_FORGE_API_KEY;
    delete process.env.BUILT_IN_FORGE_API_URL;
    delete process.env.GROQ_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  it("remaps retired Groq LLM_MODEL values to the current developer model", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "llama-3.1-8b-instant";

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "openai/gpt-oss-20b",
        choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM } = await import("./llm");
    await invokeLLM({ messages: [{ role: "user", content: "hello" }] });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(String(init?.body));
    expect(payload.model).toBe("openai/gpt-oss-20b");
    expect(payload.reasoning_effort).toBe("low");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.groq.com/openai/v1/chat/completions");
  });

  it("does not double /v1 when the Groq base URL already includes it", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai/v1";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "openai/gpt-oss-20b",
        choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 8, completion_tokens: 4, total_tokens: 12 },
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM, resolveOpenAiCompatibleUrl } = await import("./llm");
    expect(resolveOpenAiCompatibleUrl("https://api.groq.com/openai", "chat/completions")).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(resolveOpenAiCompatibleUrl("https://api.groq.com/openai/v1/", "chat/completions")).toBe("https://api.groq.com/openai/v1/chat/completions");
    await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.groq.com/openai/v1/chat/completions");
  });

  it("prefers an explicit model over LLM_MODEL", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://openrouter.ai/api";
    process.env.LLM_MODEL = "llama-3.1-8b-instant";

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "openrouter/free",
        choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM } = await import("./llm");
    await invokeLLM({ messages: [{ role: "user", content: "hello" }], model: "openrouter/free" });

    const [, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(String(init?.body));
    expect(payload.model).toBe("openrouter/free");
  });

  it("accepts GROQ_API_KEY as an alias when the Forge key is unset", async () => {
    process.env.GROQ_API_KEY = "alias-key";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "openai/gpt-oss-20b",
        choices: [{ index: 0, message: { role: "assistant", content: "aliased" }, finish_reason: "stop" }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { getLlmRuntimeStats, resetLlmStatsForTests: resetRuntimeStats } = await import("./llm-stats");
    resetRuntimeStats();
    const { invokeLLM } = await import("./llm");
    const result = await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    expect(result.choices[0]?.message.content).toBe("aliased");
    const [, init] = fetchMock.mock.calls[0];
    expect(String(init?.headers && (init.headers as Record<string, string>).authorization)).toContain("alias-key");
  });


  it("validates max token values as positive safe integers", async () => {
    const { normalizeMaxTokens } = await import("./llm");
    expect(normalizeMaxTokens(undefined)).toBeUndefined();
    expect(normalizeMaxTokens(1)).toBe(1);
    expect(normalizeMaxTokens(1024)).toBe(1024);
    for (const invalid of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => normalizeMaxTokens(invalid)).toThrow(/positive safe integer/);
    }
  });


  it("resolves snake_case and camelCase max-token aliases consistently", async () => {
    const { resolveMaxTokens } = await import("./llm");
    expect(resolveMaxTokens({ max_tokens: 128, maxTokens: 512 })).toBe(128);
    expect(resolveMaxTokens({ maxTokens: 512 })).toBe(512);
    expect(resolveMaxTokens({})).toBeUndefined();
    expect(() => resolveMaxTokens({ max_tokens: 0, maxTokens: 512 })).toThrow(/positive safe integer/);
  });


  it("resolves a bounded configurable per-attempt request timeout", async () => {
    const { resolveRequestTimeoutMs } = await import("./llm");
    expect(resolveRequestTimeoutMs(undefined)).toBe(20_000);
    expect(resolveRequestTimeoutMs("")).toBe(20_000);
    expect(resolveRequestTimeoutMs("5000")).toBe(5_000);
    expect(resolveRequestTimeoutMs("120000")).toBe(120_000);
    for (const invalid of ["999", "120001", "1.5", "NaN", "not-a-number"]) {
      expect(() => resolveRequestTimeoutMs(invalid)).toThrow(/LLM_REQUEST_TIMEOUT_MS/);
    }
  });


  it("validates the total retry deadline configuration", async () => {
    const { resolveTotalTimeoutMs } = await import("./llm");
    expect(resolveTotalTimeoutMs(undefined)).toBe(60_000);
    expect(resolveTotalTimeoutMs("5000")).toBe(5_000);
    expect(resolveTotalTimeoutMs("300000")).toBe(300_000);
    for (const invalid of ["4999", "300001", "1.5", "NaN"]) {
      expect(() => resolveTotalTimeoutMs(invalid)).toThrow(/LLM_TOTAL_TIMEOUT_MS/);
    }
  });

  it("does not begin a retry when Retry-After exceeds the remaining total deadline", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_TOTAL_TIMEOUT_MS = "5000";
    const fetchMock = vi.fn(async () => new Response("busy", {
      status: 429,
      headers: { "retry-after": "8" },
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] }))
      .rejects.toThrow(/total retry deadline/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const { resolveLlmConfig } = await import("./llm-config");
    const { getLlmRuntimeStats } = await import("./llm-stats");
    const stats = getLlmRuntimeStats(resolveLlmConfig());
    expect(stats.retryCount).toBe(0);
    expect(stats.failureCount).toBe(1);
  });


  it("resolves a bounded LLM concurrency configuration", async () => {
    const { resolveMaxConcurrentLlmRequests } = await import("./llm");
    expect(resolveMaxConcurrentLlmRequests(undefined)).toBe(10);
    expect(resolveMaxConcurrentLlmRequests("1")).toBe(1);
    expect(resolveMaxConcurrentLlmRequests("100")).toBe(100);
    for (const invalid of ["0", "101", "1.5", "NaN"]) {
      expect(() => resolveMaxConcurrentLlmRequests(invalid)).toThrow(/LLM_MAX_CONCURRENT_REQUESTS/);
    }
  });

  it("rejects excess concurrent requests and releases the slot after completion", async () => {
    const { getLlmRuntimeStats, resetLlmStatsForTests: resetRuntimeStats } = await import("./llm-stats");
    const { resolveLlmConfig } = await import("./llm-config");
    resetRuntimeStats();
    let release!: () => void;
    const { getActiveLlmRequestCount, withLlmConcurrencyLimit } = await import("./llm");
    const first = withLlmConcurrencyLimit(() => new Promise<void>((resolve) => { release = resolve; }), 1);
    expect(getActiveLlmRequestCount()).toBe(1);
    expect(getLlmRuntimeStats(resolveLlmConfig()).activeRequestCount).toBe(1);
    await expect(withLlmConcurrencyLimit(async () => "second", 1)).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS", reasonCode: "LLM_CONCURRENCY_LIMIT" });
    release();
    await first;
    expect(getActiveLlmRequestCount()).toBe(0);
    expect(getLlmRuntimeStats(resolveLlmConfig()).activeRequestCount).toBe(0);
    await expect(withLlmConcurrencyLimit(async () => "after release", 1)).resolves.toBe("after release");
  });

  it("releases the concurrency slot when a provider operation throws", async () => {
    const { getActiveLlmRequestCount, withLlmConcurrencyLimit } = await import("./llm");
    await expect(withLlmConcurrencyLimit(async () => { throw new Error("provider failure"); }, 1))
      .rejects.toThrow("provider failure");
    expect(getActiveLlmRequestCount()).toBe(0);
  });


  it("reports active slots, configured capacity, and saturation state", async () => {
    process.env.LLM_MAX_CONCURRENT_REQUESTS = "2";
    const { getLlmConcurrencySnapshot, withLlmConcurrencyLimit } = await import("./llm");
    expect(getLlmConcurrencySnapshot()).toEqual({
      activeRequests: 0,
      maxConcurrentRequests: 2,
      availableSlots: 2,
      saturated: false,
    });
    await withLlmConcurrencyLimit(async () => {
      expect(getLlmConcurrencySnapshot()).toEqual({
        activeRequests: 1,
        maxConcurrentRequests: 2,
        availableSlots: 1,
        saturated: false,
      });
    });
    expect(getLlmConcurrencySnapshot()).toEqual({
      activeRequests: 0,
      maxConcurrentRequests: 2,
      availableSlots: 2,
      saturated: false,
    });
  });


  it("maps the typed LLM capacity error to HTTP 429 through tRPC", async () => {
    const { getHTTPStatusCodeFromError } = await import("@trpc/server/http");
    const { LlmConcurrencyLimitError } = await import("./llm");
    const error = new LlmConcurrencyLimitError();
    expect(error.code).toBe("TOO_MANY_REQUESTS");
    expect(error.reasonCode).toBe("LLM_CONCURRENCY_LIMIT");
    expect(getHTTPStatusCodeFromError(error)).toBe(429);
  });


  it("builds a timestamped operations snapshot from runtime and concurrency stats", async () => {
    const { resetLlmStatsForTests, recordLlmSuccess } = await import("./llm-stats");
    resetLlmStatsForTests();
    recordLlmSuccess(42);
    const { getLlmOperationsSnapshot } = await import("./llm");
    const snapshot = getLlmOperationsSnapshot();
    expect(snapshot.runtime.successCount).toBe(1);
    expect(snapshot.runtime.lastLatencyMs).toBe(42);
    expect(snapshot.concurrency.activeRequests).toBe(0);
    expect(snapshot.concurrency.availableSlots).toBeGreaterThanOrEqual(0);
    expect(Number.isNaN(Date.parse(snapshot.capturedAt))).toBe(false);
  });


  it("allowlists admin LLM stats and never serializes provider credentials", async () => {
    const secret = "never-expose-this-provider-secret";
    process.env.BUILT_IN_FORGE_API_KEY = secret;
    const { getLlmOperationsSnapshot } = await import("./llm");
    const serialized = JSON.stringify(getLlmOperationsSnapshot());
    expect(serialized).not.toContain(secret);
    expect(serialized).not.toContain("apiKey");
    expect(serialized).toContain("keySource");
  });

  it("does not expose provider response bodies in invoke or model-list errors", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    const secretDiagnostic = "provider-echoed-sensitive-prompt-and-token";

    const fetchMock = vi.fn(async () => new Response(secretDiagnostic, { status: 502 }));
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM, listLLMModels } = await import("./llm");
    const invokeError = await invokeLLM({ messages: [{ role: "user", content: "hello" }] })
      .then(() => null, error => error as Error);
    const modelsError = await listLLMModels()
      .then(() => null, error => error as Error);

    expect(invokeError?.message).toBe("LLM invoke failed: HTTP 502");
    expect(modelsError?.message).toBe("List LLM models failed: HTTP 502");
    expect(invokeError?.message).not.toContain(secretDiagnostic);
    expect(modelsError?.message).not.toContain(secretDiagnostic);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws a clear error when no provider key is configured", async () => {
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] })).rejects.toThrow(/not configured/);
  });

  it("retries HTTP 429 using Retry-After and does not retry model 404s", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("slow down", { status: 429, headers: { "retry-after": "0" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "openai/gpt-oss-20b",
        choices: [{ index: 0, message: { role: "assistant", content: "after retry" }, finish_reason: "stop" }],
      }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const { getLlmRuntimeStats, resetLlmStatsForTests: resetRuntimeStats } = await import("./llm-stats");
    resetRuntimeStats();
    const { invokeLLM } = await import("./llm");
    const result = await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    expect(result.choices[0]?.message.content).toBe("after retry");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const { resolveLlmConfig } = await import("./llm-config");
    const afterRetry = getLlmRuntimeStats(resolveLlmConfig());
    expect(afterRetry.successCount).toBe(1);
    expect(afterRetry.retryCount).toBe(1);
    expect(afterRetry.latencySampleCount).toBe(1);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: { code: "model_not_found" } }), { status: 404 }));
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] })).rejects.toThrow(/404/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const afterFailure = getLlmRuntimeStats(resolveLlmConfig());
    expect(afterFailure.failureCount).toBe(1);
    expect(afterFailure.retryCount).toBe(1);
    expect(afterFailure.latencySampleCount).toBe(2);
  });
});
