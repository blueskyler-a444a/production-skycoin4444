import { afterEach, describe, expect, it, vi } from "vitest";

describe("LLM_MODEL forwarding", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.LLM_MODEL;
    delete process.env.BUILT_IN_FORGE_API_KEY;
    delete process.env.BUILT_IN_FORGE_API_URL;
  });

  it("forwards process.env.LLM_MODEL when the caller does not pass a model", async () => {
    process.env.BUILT_IN_FORGE_API_KEY = "test-key";
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai";
    process.env.LLM_MODEL = "llama-3.1-8b-instant";

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({
        id: "cmpl",
        created: 1,
        model: "llama-3.1-8b-instant",
        choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
      }), { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { invokeLLM } = await import("./llm");
    await invokeLLM({ messages: [{ role: "user", content: "hello" }] });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(String(init?.body));
    expect(payload.model).toBe("llama-3.1-8b-instant");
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
});
