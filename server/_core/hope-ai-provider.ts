/**
 * Provider-independent HOPE AI transport boundary.
 *
 * This module is server-only. It reads credentials from process.env and never
 * exposes provider keys to callers. It deliberately does not write usage rows;
 * quota reservation and durable accounting are separate, mandatory layers
 * before this adapter is exposed to public users.
 */
export type HopeAiRole = "system" | "user" | "assistant";

export type HopeAiMessage = {
  role: HopeAiRole;
  content: string;
};

export type HopeAiRequest = {
  messages: HopeAiMessage[];
  maxOutputTokens: number;
  temperature?: number;
  requestId?: string;
};

export type HopeAiUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type HopeAiResponse = {
  provider: string;
  model: string;
  text: string;
  usage: HopeAiUsage;
  requestId?: string;
  latencyMs: number;
};

export interface HopeAiProvider {
  readonly id: string;
  generate(request: HopeAiRequest): Promise<HopeAiResponse>;
}

export type HopeAiProviderId = "openai-compatible" | "anthropic";

export class HopeAiProviderError extends Error {
  readonly provider: string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(message: string, options: { provider: string; status?: number; retryable?: boolean }) {
    super(message);
    this.name = "HopeAiProviderError";
    this.provider = options.provider;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
  }
}

const MAX_INPUT_MESSAGES = 40;
const MAX_MESSAGE_CHARS = 20_000;
const MAX_OUTPUT_TOKENS = 4_096;
const REQUEST_TIMEOUT_MS = 25_000;

function validateRequest(request: HopeAiRequest): void {
  if (!Array.isArray(request.messages) || request.messages.length === 0 || request.messages.length > MAX_INPUT_MESSAGES) {
    throw new Error(`HOPE AI requires between 1 and ${MAX_INPUT_MESSAGES} messages`);
  }
  for (const message of request.messages) {
    if (!message || !["system", "user", "assistant"].includes(message.role)) {
      throw new Error("HOPE AI message role is invalid");
    }
    if (typeof message.content !== "string" || message.content.length === 0 || message.content.length > MAX_MESSAGE_CHARS) {
      throw new Error("HOPE AI message content is empty or exceeds the size limit");
    }
  }
  if (!Number.isInteger(request.maxOutputTokens) || request.maxOutputTokens < 1 || request.maxOutputTokens > MAX_OUTPUT_TOKENS) {
    throw new Error(`HOPE AI maxOutputTokens must be an integer from 1 to ${MAX_OUTPUT_TOKENS}`);
  }
  if (request.temperature !== undefined && (!Number.isFinite(request.temperature) || request.temperature < 0 || request.temperature > 2)) {
    throw new Error("HOPE AI temperature must be between 0 and 2");
  }
}

function parseUsage(value: any, inputKey: string, outputKey: string): HopeAiUsage {
  const inputTokens = Number(value?.[inputKey] ?? 0);
  const outputTokens = Number(value?.[outputKey] ?? 0);
  if (!Number.isSafeInteger(inputTokens) || inputTokens < 0 || !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    throw new Error("Provider returned invalid token usage");
  }
  return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens };
}

function retryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
}

async function providerFetch(provider: string, url: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch {
    throw new HopeAiProviderError("Provider request failed or timed out", { provider, retryable: true });
  }
  if (!response.ok) {
    // Do not echo provider response bodies; they can contain sensitive request data.
    throw new HopeAiProviderError(`Provider request failed with HTTP ${response.status}`, {
      provider,
      status: response.status,
      retryable: retryableStatus(response.status),
    });
  }
  return response;
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required to use this HOPE AI provider`);
  return value;
}

function providerBaseUrl(): string {
  const value = (process.env.HOPE_AI_BASE_URL || "https://api.openai.com/v1").trim();
  let parsed: URL;
  try { parsed = new URL(value); } catch { throw new Error("HOPE_AI_BASE_URL must be a valid HTTPS URL"); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("HOPE_AI_BASE_URL must use HTTPS and must not include embedded credentials");
  }
  return value.replace(/\/+$/, "");
}

export class OpenAiCompatibleHopeProvider implements HopeAiProvider {
  readonly id = "openai-compatible";
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(options: { apiKey: string; model: string; baseUrl?: string }) {
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.baseUrl = (options.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const parsed = new URL(this.baseUrl);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      throw new Error("HOPE AI compatible provider URL must use HTTPS without embedded credentials");
    }
  }

  async generate(request: HopeAiRequest): Promise<HopeAiResponse> {
    validateRequest(request);
    const started = Date.now();
    const response = await providerFetch(this.id, `${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages: request.messages,
        max_tokens: request.maxOutputTokens,
        ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
      }),
    });
    const data = await response.json() as any;
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new HopeAiProviderError("Provider returned an invalid completion", { provider: this.id });
    return {
      provider: this.id,
      model: typeof data.model === "string" ? data.model : this.model,
      text,
      usage: parseUsage(data.usage, "prompt_tokens", "completion_tokens"),
      requestId: request.requestId,
      latencyMs: Date.now() - started,
    };
  }
}

export class AnthropicHopeProvider implements HopeAiProvider {
  readonly id = "anthropic";
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(options: { apiKey: string; model: string; baseUrl?: string }) {
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.baseUrl = (options.baseUrl || "https://api.anthropic.com").replace(/\/+$/, "");
    const parsed = new URL(this.baseUrl);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      throw new Error("Anthropic provider URL must use HTTPS without embedded credentials");
    }
  }

  async generate(request: HopeAiRequest): Promise<HopeAiResponse> {
    validateRequest(request);
    const started = Date.now();
    const system = request.messages.filter(message => message.role === "system").map(message => message.content).join("\n\n");
    const messages = request.messages.filter(message => message.role !== "system").map(message => ({
      role: message.role,
      content: message.content,
    }));
    if (messages.length === 0) throw new Error("Anthropic requires at least one user or assistant message");
    const response = await providerFetch(this.id, `${this.baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: request.maxOutputTokens,
        ...(system ? { system } : {}),
        messages,
        ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
      }),
    });
    const data = await response.json() as any;
    const text = Array.isArray(data?.content)
      ? data.content.filter((part: any) => part?.type === "text").map((part: any) => String(part.text || "")).join("")
      : "";
    if (!text) throw new HopeAiProviderError("Provider returned an invalid completion", { provider: this.id });
    return {
      provider: this.id,
      model: typeof data.model === "string" ? data.model : this.model,
      text,
      usage: parseUsage(data.usage, "input_tokens", "output_tokens"),
      requestId: typeof data.id === "string" ? data.id : request.requestId,
      latencyMs: Date.now() - started,
    };
  }
}

/**
 * Explicit provider selection: no silent fallback and no client-side secrets.
 * A missing key/model fails closed instead of switching to a different vendor.
 */
export function createHopeAiProviderFromEnv(): HopeAiProvider {
  const provider = (process.env.HOPE_AI_PROVIDER || "openai-compatible").trim().toLowerCase();
  if (provider === "anthropic") {
    return new AnthropicHopeProvider({
      apiKey: requiredEnv("ANTHROPIC_API_KEY"),
      model: requiredEnv("HOPE_AI_MODEL"),
      baseUrl: process.env.HOPE_AI_BASE_URL || "https://api.anthropic.com",
    });
  }
  if (provider === "openai-compatible") {
    return new OpenAiCompatibleHopeProvider({
      apiKey: requiredEnv("HOPE_AI_API_KEY"),
      model: requiredEnv("HOPE_AI_MODEL"),
      baseUrl: providerBaseUrl(),
    });
  }
  throw new Error("Unsupported HOPE_AI_PROVIDER; choose openai-compatible or anthropic");
}

export async function generateHopeAiResponse(
  request: HopeAiRequest,
  provider: HopeAiProvider = createHopeAiProviderFromEnv(),
): Promise<HopeAiResponse> {
  validateRequest(request);
  return provider.generate(request);
}
