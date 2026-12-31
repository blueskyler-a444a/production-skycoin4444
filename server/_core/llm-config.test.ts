import { afterEach, describe, expect, it } from "vitest";
import { resolveLlmConfig, resolveLlmMaxCompletionTokens, resolveOpenAiCompatibleUrl } from "./llm-config";
import { getLlmRuntimeStats, recordLlmFallback, recordLlmSuccess, resetLlmStatsForTests } from "./llm-stats";
import { consumeGuestHopeTrial, guestTrialKey, HOPE_AI_GUEST_TRIAL_LIMIT, peekGuestHopeTrial, resetGuestHopeTrialForTests } from "../hope-ai-guest-trial";

afterEach(() => {
  delete process.env.BUILT_IN_FORGE_API_KEY;
  delete process.env.BUILT_IN_FORGE_API_URL;
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.LLM_MODEL;
  delete process.env.LLM_MAX_COMPLETION_TOKENS;
  resetLlmStatsForTests();
  resetGuestHopeTrialForTests();
});

describe("shared LLM config resolver", () => {
  it("prefers Forge env vars and remaps retired Groq models", () => {
    process.env.BUILT_IN_FORGE_API_URL = "https://api.groq.com/openai/v1";
    process.env.BUILT_IN_FORGE_API_KEY = "forge-key";
    process.env.GROQ_API_KEY = "alias-should-not-win";
    process.env.LLM_MODEL = "llama-3.1-8b-instant";
    const config = resolveLlmConfig();
    expect(config.configured).toBe(true);
    expect(config.keySource).toBe("BUILT_IN_FORGE_API_KEY");
    expect(config.requestedModel).toBe("llama-3.1-8b-instant");
    expect(config.model).toBe("openai/gpt-oss-20b");
    expect(config.remappedFrom).toBe("llama-3.1-8b-instant");
    expect(config.chatUrl).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(config.apiKey).toBe("forge-key");
  });

  it("uses GROQ_API_KEY when Forge is unset and reports unconfigured otherwise", () => {
    process.env.GROQ_API_KEY = "groq-alias";
    const aliased = resolveLlmConfig();
    expect(aliased.configured).toBe(true);
    expect(aliased.keySource).toBe("GROQ_API_KEY");
    expect(aliased.model).toBe("openai/gpt-oss-20b");

    delete process.env.GROQ_API_KEY;
    const missing = resolveLlmConfig();
    expect(missing.configured).toBe(false);
    expect(missing.keySource).toBe("none");
  });

  it("normalizes bare Groq hosts onto the OpenAI-compatible path", () => {
    expect(resolveOpenAiCompatibleUrl("https://api.groq.com", "chat/completions")).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(resolveOpenAiCompatibleUrl("https://api.groq.com/v1", "chat/completions")).toBe("https://api.groq.com/openai/v1/chat/completions");
  });
});

describe("AI status stats and guest trial", () => {
  it("reports last success and fallback rate without secrets", () => {
    process.env.BUILT_IN_FORGE_API_KEY = "secret-key";
    process.env.LLM_MODEL = "openai/gpt-oss-20b";
    recordLlmSuccess();
    recordLlmFallback();
    const status = getLlmRuntimeStats(resolveLlmConfig());
    expect(status.configured).toBe(true);
    expect(status.lastSuccessAt).toBeTruthy();
    expect(status.fallbackRate).toBe(0.5);
    expect(JSON.stringify(status)).not.toContain("secret-key");
  });

  it("gives guests a small trial and then asks them to sign in", () => {
    const key = guestTrialKey("203.0.113.10", undefined);
    for (let i = 0; i < HOPE_AI_GUEST_TRIAL_LIMIT; i += 1) {
      const row = consumeGuestHopeTrial(key);
      expect(row.exhausted).toBe(i === HOPE_AI_GUEST_TRIAL_LIMIT - 1);
    }
    expect(peekGuestHopeTrial(key).exhausted).toBe(true);
    expect(consumeGuestHopeTrial(key).remaining).toBe(0);
  });
});


describe("LLM completion-token cap", () => {
  it("preserves existing behavior when the cap is unset", () => {
    expect(resolveLlmMaxCompletionTokens()).toBeUndefined();
    expect(resolveLlmMaxCompletionTokens(500)).toBe(500);
  });

  it("supplies the configured cap when no request limit is provided", () => {
    process.env.LLM_MAX_COMPLETION_TOKENS = "800";
    expect(resolveLlmMaxCompletionTokens()).toBe(800);
  });

  it("clamps caller limits to the configured ceiling", () => {
    process.env.LLM_MAX_COMPLETION_TOKENS = "800";
    expect(resolveLlmMaxCompletionTokens(1200)).toBe(800);
    expect(resolveLlmMaxCompletionTokens(300)).toBe(300);
  });

  it.each(["0", "-1", "1.5", "not-a-number", "9007199254740992"])(
    "rejects an invalid configured cap: %s",
    value => {
      process.env.LLM_MAX_COMPLETION_TOKENS = value;
      expect(() => resolveLlmMaxCompletionTokens(100)).toThrow(/LLM_MAX_COMPLETION_TOKENS/);
    },
  );

  it("rejects an invalid caller limit when a cap is enabled", () => {
    process.env.LLM_MAX_COMPLETION_TOKENS = "800";
    expect(() => resolveLlmMaxCompletionTokens(0)).toThrow(/positive safe integer/);
  });
});
