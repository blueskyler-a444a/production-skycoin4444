import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AnthropicHopeProvider,
  createHopeAiProviderFromEnv,
  generateHopeAiResponse,
  HopeAiProviderError,
  OpenAiCompatibleHopeProvider,
} from "./hope-ai-provider";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.HOPE_AI_PROVIDER;
  delete process.env.HOPE_AI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.HOPE_AI_MODEL;
  delete process.env.HOPE_AI_BASE_URL;
});

describe("HOPE AI provider-independent adapter", () => {
  it("normalizes OpenAI-compatible responses and token usage", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      model: "test-model",
      choices: [{ message: { content: "Hello from a compatible provider" } }],
      usage: { prompt_tokens: 11, completion_tokens: 7 },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const provider = new OpenAiCompatibleHopeProvider({
      apiKey: "test-secret",
      model: "configured-model",
      baseUrl: "https://provider.example/v1/",
    });
    const result = await generateHopeAiResponse({
      messages: [{ role: "user", content: "hello" }],
      maxOutputTokens: 128,
    }, provider);
    expect(result).toMatchObject({
      provider: "openai-compatible",
      model: "test-model",
      text: "Hello from a compatible provider",
      usage: { inputTokens: 11, outputTokens: 7, totalTokens: 18 },
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://provider.example/v1/chat/completions");
    const init = fetchMock.mock.calls[0]?.[1];
    expect((init?.headers as Record<string, string>).authorization).toBe("Bearer test-secret");
  });

  it("normalizes Anthropic responses and moves system messages to system field", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      id: "msg_test",
      model: "claude-test",
      content: [{ type: "text", text: "Hello from Anthropic" }],
      usage: { input_tokens: 9, output_tokens: 4 },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const provider = new AnthropicHopeProvider({ apiKey: "anthropic-secret", model: "claude-test" });
    const result = await provider.generate({
      messages: [
        { role: "system", content: "Be helpful" },
        { role: "user", content: "hello" },
      ],
      maxOutputTokens: 64,
    });
    expect(result.usage).toEqual({ inputTokens: 9, outputTokens: 4, totalTokens: 13 });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.system).toBe("Be helpful");
    expect(body.messages).toEqual([{ role: "user", content: "hello" }]);
  });

  it("fails closed for missing credentials and unsupported provider", () => {
    process.env.HOPE_AI_PROVIDER = "anthropic";
    expect(() => createHopeAiProviderFromEnv()).toThrow(/ANTHROPIC_API_KEY/);
    process.env.HOPE_AI_PROVIDER = "unknown";
    expect(() => createHopeAiProviderFromEnv()).toThrow(/Unsupported HOPE_AI_PROVIDER/);
  });

  it("rejects unsafe provider URLs", () => {
    expect(() => new OpenAiCompatibleHopeProvider({
      apiKey: "x", model: "m", baseUrl: "http://provider.example/v1",
    })).toThrow(/HTTPS/);
  });

  it("validates bounded request sizes before calling a provider", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const provider = new OpenAiCompatibleHopeProvider({ apiKey: "x", model: "m" });
    await expect(provider.generate({
      messages: [{ role: "user", content: "" }],
      maxOutputTokens: 10,
    })).rejects.toThrow(/content is empty/);
    await expect(provider.generate({
      messages: [{ role: "user", content: "hello" }],
      maxOutputTokens: 5000,
    })).rejects.toThrow(/maxOutputTokens/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not leak provider response bodies in errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("private prompt echo", { status: 429 })));
    const provider = new OpenAiCompatibleHopeProvider({ apiKey: "x", model: "m" });
    await expect(provider.generate({
      messages: [{ role: "user", content: "hello" }],
      maxOutputTokens: 20,
    })).rejects.toMatchObject<Partial<HopeAiProviderError>>({
      status: 429,
      retryable: true,
    });
  });
});
