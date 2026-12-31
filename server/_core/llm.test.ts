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




  it("rejects malformed successful chat responses without exposing the body", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    const fetchMock = vi.fn(async () => new Response("not-json private-diagnostic", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] }))
      .rejects.toThrow("LLM provider returned invalid JSON");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects successful chat payloads that omit a usable assistant message", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] }))
      .rejects.toThrow("LLM provider returned an invalid response shape");
  });

  it("rejects malformed successful model-list payloads", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ object: "list" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { listLLMModels } = await import("./llm");
    await expect(listLLMModels()).rejects.toThrow("LLM model-list provider returned an invalid response shape");
  });

  it("does not retry an explicit provider request timeout", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";
    const timeout = new DOMException("request timed out", "TimeoutError");
    const fetchMock = vi.fn(async () => { throw timeout; });
    vi.stubGlobal("fetch", fetchMock);
    const { invokeLLM } = await import("./llm");
    await expect(invokeLLM({ messages: [{ role: "user", content: "hello" }] }))
      .rejects.toMatchObject({ name: "TimeoutError" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fails fast on a cancelled model-list request", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    const fetchMock = vi.fn(async () => { throw new DOMException("aborted", "AbortError"); });
    vi.stubGlobal("fetch", fetchMock);
    const { listLLMModels } = await import("./llm");
    await expect(listLLMModels()).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not expose provider error bodies from chat completion failures", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";
    const fetchMock = vi.fn(async () =>
      new Response("upstream diagnostic api_key=provider-secret prompt=private-user-text", { status: 400 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { invokeLLM } = await import("./llm");
    let thrown: unknown;
    try {
      await invokeLLM({ messages: [{ role: "user", content: "hello" }] });
    } catch (error) {
      thrown = error;
    }
    expect(String(thrown)).toContain("LLM invoke failed with HTTP 400");
    expect(String(thrown)).not.toContain("provider-secret");
    expect(String(thrown)).not.toContain("private-user-text");
    expect(String(thrown)).not.toContain("upstream diagnostic");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not expose provider error bodies from model-list failures", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    const fetchMock = vi.fn(async () =>
      new Response("authorization=Bearer provider-secret", { status: 401 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { listLLMModels } = await import("./llm");
    await expect(listLLMModels()).rejects.toThrow("List LLM models failed with HTTP 401");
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
