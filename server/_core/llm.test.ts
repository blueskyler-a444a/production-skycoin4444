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

    const { invokeLLM } = await import("./llm");
    const result = await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    expect(result.choices[0]?.message.content).toBe("aliased");
    const [, init] = fetchMock.mock.calls[0];
    expect(String(init?.headers && (init.headers as Record<string, string>).authorization)).toContain("alias-key");
  });

  it("throws a clear error when no provider key is configured", async () => {
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] })).rejects.toThrow(/not configured/);
  });

  it("combines caller cancellation with the built-in timeout and does not retry aborts", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";

    const controller = new AbortController();
    let observedSignal: AbortSignal | undefined;
    const fetchMock = vi.fn(async (_url: unknown, init?: RequestInit) => {
      observedSignal = init?.signal ?? undefined;
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        controller.abort();
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({
      messages: [{ role: "user", content: "hello" }],
      signal: controller.signal,
    })).rejects.toBeTruthy();

    expect(observedSignal).toBeDefined();
    expect(observedSignal).not.toBe(controller.signal);
    expect(observedSignal?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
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

    const { invokeLLM } = await import("./llm");
    const result = await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    expect(result.choices[0]?.message.content).toBe("after retry");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ error: { code: "model_not_found" } }), { status: 404 }));
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] })).rejects.toThrow(/404/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
