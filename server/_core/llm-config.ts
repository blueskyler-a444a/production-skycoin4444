/**
 * Shared LLM provider config. Primary source is the Forge/OpenAI-compatible
 * trio used in production; GROQ_API_KEY is an alias when the Forge key is unset.
 * Never log or return raw key material from status helpers.
 */

export const GROQ_OPENAI_BASE_URL = "https://api.groq.com/openai";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-20b";
export const GROQ_RETIRED_MODEL_REPLACEMENTS: Record<string, string> = {
  "llama-3.1-8b-instant": "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile": "openai/gpt-oss-120b",
};

export type LlmKeySource =
  | "BUILT_IN_FORGE_API_KEY"
  | "GROQ_API_KEY"
  | "OPENAI_API_KEY"
  | "none";

export type LlmConfig = {
  configured: boolean;
  apiKey: string;
  baseUrl: string;
  chatUrl: string;
  modelsUrl: string;
  requestedModel: string;
  model: string;
  remappedFrom: string | null;
  keySource: LlmKeySource;
  providerHost: string;
};

export function resolveOpenAiCompatibleUrl(baseUrl: string, path: "chat/completions" | "models") {
  const trimmed = normalizeProviderBaseUrl(baseUrl);
  if (!trimmed) {
    return path === "models"
      ? `${GROQ_OPENAI_BASE_URL}/v1/models`
      : `${GROQ_OPENAI_BASE_URL}/v1/chat/completions`;
  }
  if (trimmed.endsWith(`/${path}`)) return trimmed;
  if (trimmed.endsWith("/v1")) return `${trimmed}/${path}`;
  return `${trimmed}/v1/${path}`;
}

export function normalizeProviderBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (/(^|\.)groq\.com$/i.test(url.hostname)) {
      if (url.pathname === "/" || url.pathname === "") {
        return `${url.origin}/openai`;
      }
      if (url.pathname === "/v1" || url.pathname.startsWith("/v1/")) {
        return `${url.origin}/openai${url.pathname.replace(/\/chat\/completions$|\/models$/, "")}`.replace(/\/+$/, "");
      }
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const value of values) {
    const trimmed = (value ?? "").trim();
    if (trimmed) return trimmed;
  }
  return "";
}

function resolveKey(): { apiKey: string; keySource: LlmKeySource } {
  const forge = (process.env.BUILT_IN_FORGE_API_KEY ?? "").trim();
  if (forge) return { apiKey: forge, keySource: "BUILT_IN_FORGE_API_KEY" };
  const groq = (process.env.GROQ_API_KEY ?? "").trim();
  if (groq) return { apiKey: groq, keySource: "GROQ_API_KEY" };
  const openai = (process.env.OPENAI_API_KEY ?? "").trim();
  if (openai) return { apiKey: openai, keySource: "OPENAI_API_KEY" };
  return { apiKey: "", keySource: "none" };
}

function resolveBaseUrl(keySource: LlmKeySource): string {
  const forgeUrl = (process.env.BUILT_IN_FORGE_API_URL ?? "").trim();
  if (forgeUrl) return normalizeProviderBaseUrl(forgeUrl);
  const groqUrl = (process.env.GROQ_API_URL ?? "").trim();
  if (groqUrl) return normalizeProviderBaseUrl(groqUrl);
  if (keySource === "GROQ_API_KEY" || keySource === "BUILT_IN_FORGE_API_KEY") {
    return GROQ_OPENAI_BASE_URL;
  }
  return "";
}

function hostnameOf(baseUrl: string): string {
  try {
    return new URL(baseUrl.includes("://") ? baseUrl : `https://${baseUrl}`).hostname;
  } catch {
    return "";
  }
}

export function remapRetiredGroqModel(model: string, baseUrl: string): { model: string; remappedFrom: string | null } {
  const requested = model.trim();
  if (!requested) return { model: requested, remappedFrom: null };
  if (!/groq\.com/i.test(baseUrl) && !/groq\.com/i.test(hostnameOf(baseUrl))) {
    return { model: requested, remappedFrom: null };
  }
  const replacement = GROQ_RETIRED_MODEL_REPLACEMENTS[requested];
  if (!replacement) return { model: requested, remappedFrom: null };
  return { model: replacement, remappedFrom: requested };
}

export function resolveDefaultModel(explicit: string | undefined, baseUrl: string): string {
  if (explicit?.trim()) return explicit.trim();
  if (process.env.LLM_MODEL?.trim()) return process.env.LLM_MODEL.trim();
  if (/groq\.com/i.test(baseUrl) || !baseUrl) return GROQ_DEFAULT_MODEL;
  return "";
}

export function resolveLlmConfig(explicitModel?: string): LlmConfig {
  const { apiKey, keySource } = resolveKey();
  const baseUrl = resolveBaseUrl(keySource);
  const requestedModel = resolveDefaultModel(explicitModel, baseUrl);
  const remapped = remapRetiredGroqModel(requestedModel, baseUrl || GROQ_OPENAI_BASE_URL);
  return {
    configured: Boolean(apiKey),
    apiKey,
    baseUrl,
    chatUrl: resolveOpenAiCompatibleUrl(baseUrl, "chat/completions"),
    modelsUrl: resolveOpenAiCompatibleUrl(baseUrl, "models"),
    requestedModel,
    model: remapped.model || requestedModel,
    remappedFrom: remapped.remappedFrom,
    keySource,
    providerHost: hostnameOf(baseUrl),
  };
}

/**
 * Optional per-request completion-token ceiling. This is an opt-in guardrail:
 * unset means existing caller/provider behavior is preserved.
 */
export function resolveLlmMaxCompletionTokens(requested?: number): number | undefined {
  const rawLimit = (process.env.LLM_MAX_COMPLETION_TOKENS ?? "").trim();
  if (!rawLimit) return requested;

  const limit = Number(rawLimit);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1_000_000) {
    throw new Error("LLM_MAX_COMPLETION_TOKENS must be a positive safe integer no greater than 1000000");
  }
  if (requested !== undefined && (!Number.isSafeInteger(requested) || requested < 1)) {
    throw new Error("LLM max completion tokens must be a positive safe integer when a token cap is enabled");
  }
  return requested === undefined ? limit : Math.min(requested, limit);
}

export function isLlmConfigured(): boolean {
  return resolveLlmConfig().configured;
}

export function groqApiKey(): string {
  return resolveLlmConfig().apiKey;
}
