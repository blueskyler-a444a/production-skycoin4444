import { TRPCError } from "@trpc/server";
import {
  groqApiKey as resolveSharedApiKey,
  resolveLlmConfig,
} from "./llm-config";
import { getLlmRuntimeStats, recordLlmFailure, recordLlmRequestEnd, recordLlmRequestStart, recordLlmRetry, recordLlmSuccess } from "./llm-stats";

export { resolveOpenAiCompatibleUrl } from "./llm-config";

export type Role = "system" | "user" | "assistant" | "tool" | "function";

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4" ;
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  model?: string;
  thinking?: Record<string, unknown>;
  reasoning?: Record<string, unknown>;
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

const ensureArray = (
  value: MessageContent | MessageContent[]
): MessageContent[] => (Array.isArray(value) ? value : [value]);

const normalizeContentPart = (
  part: MessageContent
): TextContent | ImageContent | FileContent => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }

  if (part.type === "text") {
    return part;
  }

  if (part.type === "image_url") {
    return part;
  }

  if (part.type === "file_url") {
    return part;
  }

  throw new Error("Unsupported message content part");
};

const normalizeMessage = (message: Message) => {
  const { role, name, tool_call_id } = message;

  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content)
      .map(part => (typeof part === "string" ? part : JSON.stringify(part)))
      .join("\n");

    return {
      role,
      name,
      tool_call_id,
      content,
    };
  }

  const contentParts = ensureArray(message.content).map(normalizeContentPart);

  // If there's only text content, collapse to a single string for compatibility
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text,
    };
  }

  return {
    role,
    name,
    content: contentParts,
  };
};

const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): "none" | "auto" | ToolChoiceExplicit | undefined => {
  if (!toolChoice) return undefined;

  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }

  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }

    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }

    return {
      type: "function",
      function: { name: tools[0].function.name },
    };
  }

  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name },
    };
  }

  return toolChoice;
};

const forgeApiKey = () => resolveSharedApiKey();

const assertApiKey = () => {
  if (!forgeApiKey()) {
    throw new Error("LLM API key is not configured");
  }
};

const resolveDefaultModel = (explicit?: string) => {
  const config = resolveLlmConfig(explicit);
  return config.model || undefined;
};

const normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema,
}: {
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
}):
  | { type: "json_schema"; json_schema: JsonSchema }
  | { type: "text" }
  | { type: "json_object" }
  | undefined => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (
      explicitFormat.type === "json_schema" &&
      !explicitFormat.json_schema?.schema
    ) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
    }
    return explicitFormat;
  }

  const schema = outputSchema || output_schema;
  if (!schema) return undefined;

  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }

  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...(typeof schema.strict === "boolean" ? { strict: schema.strict } : {}),
    },
  };
};

const RETRY_MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 400;
const RETRY_MAX_DELAY_MS = 8_000;
const REQUEST_TIMEOUT_MS = 20_000;
const MIN_REQUEST_TIMEOUT_MS = 1_000;
const MAX_REQUEST_TIMEOUT_MS = 120_000;
const DEFAULT_TOTAL_TIMEOUT_MS = 60_000;
const MIN_TOTAL_TIMEOUT_MS = 5_000;
const MAX_TOTAL_TIMEOUT_MS = 300_000;
const DEFAULT_MAX_CONCURRENT_LLM_REQUESTS = 10;
const MIN_MAX_CONCURRENT_LLM_REQUESTS = 1;
const MAX_MAX_CONCURRENT_LLM_REQUESTS = 100;
let activeLlmRequests = 0;

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

const parseRetryAfter = (value: string | null): number | undefined => {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
};

const computeBackoffDelay = (
  attempt: number,
  retryAfterMs?: number
): number => {
  const cap = Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);
  const jittered = cap / 2 + Math.random() * (cap / 2);
  return Math.min(Math.max(jittered, retryAfterMs ?? 0), RETRY_MAX_DELAY_MS);
};

const isRetryableStatus = (status: number) =>
  status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;

export function resolveRequestTimeoutMs(raw = process.env.LLM_REQUEST_TIMEOUT_MS): number {
  if (raw === undefined || raw.trim() === "") return REQUEST_TIMEOUT_MS;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < MIN_REQUEST_TIMEOUT_MS || value > MAX_REQUEST_TIMEOUT_MS) {
    throw new Error(`LLM_REQUEST_TIMEOUT_MS must be an integer between ${MIN_REQUEST_TIMEOUT_MS} and ${MAX_REQUEST_TIMEOUT_MS}`);
  }
  return value;
}

export function resolveTotalTimeoutMs(raw = process.env.LLM_TOTAL_TIMEOUT_MS): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_TOTAL_TIMEOUT_MS;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < MIN_TOTAL_TIMEOUT_MS || value > MAX_TOTAL_TIMEOUT_MS) {
    throw new Error(`LLM_TOTAL_TIMEOUT_MS must be an integer between ${MIN_TOTAL_TIMEOUT_MS} and ${MAX_TOTAL_TIMEOUT_MS}`);
  }
  return value;
}

export class LlmConcurrencyLimitError extends TRPCError {
  readonly reasonCode = "LLM_CONCURRENCY_LIMIT";

  constructor() {
    super({ code: "TOO_MANY_REQUESTS", message: "LLM concurrency limit reached" });
    this.name = "LlmConcurrencyLimitError";
  }
}

export function resolveMaxConcurrentLlmRequests(raw = process.env.LLM_MAX_CONCURRENT_REQUESTS): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_MAX_CONCURRENT_LLM_REQUESTS;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < MIN_MAX_CONCURRENT_LLM_REQUESTS || value > MAX_MAX_CONCURRENT_LLM_REQUESTS) {
    throw new Error(`LLM_MAX_CONCURRENT_REQUESTS must be an integer between ${MIN_MAX_CONCURRENT_LLM_REQUESTS} and ${MAX_MAX_CONCURRENT_LLM_REQUESTS}`);
  }
  return value;
}

export function getActiveLlmRequestCount(): number {
  return activeLlmRequests;
}

export function getLlmOperationsSnapshot() {
  const stats = getLlmRuntimeStats(resolveLlmConfig());
  return {
    capturedAt: new Date().toISOString(),
    runtime: {
      configured: stats.configured,
      model: stats.model,
      requestedModel: stats.requestedModel,
      remappedFrom: stats.remappedFrom,
      providerHost: stats.providerHost,
      keySource: stats.keySource,
      lastSuccessAt: stats.lastSuccessAt,
      lastFailureAt: stats.lastFailureAt,
      lastFailureStatus: stats.lastFailureStatus,
      successCount: stats.successCount,
      failureCount: stats.failureCount,
      fallbackCount: stats.fallbackCount,
      fallbackRate: stats.fallbackRate,
      lastLatencyMs: stats.lastLatencyMs,
      averageLatencyMs: stats.averageLatencyMs,
      latencySampleCount: stats.latencySampleCount,
      retryCount: stats.retryCount,
      activeRequestCount: stats.activeRequestCount,
    },
    concurrency: getLlmConcurrencySnapshot(),
  };
}

export function getLlmConcurrencySnapshot() {
  const maxConcurrentRequests = resolveMaxConcurrentLlmRequests();
  const activeRequests = activeLlmRequests;
  const availableSlots = Math.max(0, maxConcurrentRequests - activeRequests);
  return {
    activeRequests,
    maxConcurrentRequests,
    availableSlots,
    saturated: availableSlots === 0,
  };
}

export async function withLlmConcurrencyLimit<T>(
  operation: () => Promise<T>,
  maxConcurrent = resolveMaxConcurrentLlmRequests(),
): Promise<T> {
  if (!Number.isSafeInteger(maxConcurrent) || maxConcurrent < 1 || maxConcurrent > MAX_MAX_CONCURRENT_LLM_REQUESTS) {
    throw new Error("LLM concurrency limit must be an integer between 1 and 100");
  }
  if (activeLlmRequests >= maxConcurrent) {
    throw new LlmConcurrencyLimitError();
  }
  activeLlmRequests += 1;
  recordLlmRequestStart();
  try {
    return await operation();
  } finally {
    activeLlmRequests -= 1;
    recordLlmRequestEnd();
  }
}

const withTimeout = (init: FetchInit, timeoutMs = resolveRequestTimeoutMs()): FetchInit => {
  if (init.signal) return init;
  return { ...init, signal: AbortSignal.timeout(timeoutMs) };
};

const fetchWithBackoff = async (
  url: string,
  init: FetchInit
): Promise<Response> => {
  let lastError: unknown;
  const totalDeadline = Date.now() + resolveTotalTimeoutMs();
  const perAttemptTimeout = resolveRequestTimeoutMs();

  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    const remainingMs = totalDeadline - Date.now();
    if (remainingMs <= 0) throw new Error("LLM request exceeded total retry deadline");
    try {
      const response = await fetch(url, withTimeout(init, Math.min(perAttemptTimeout, remainingMs)));
      if (response.ok || !isRetryableStatus(response.status) || attempt === RETRY_MAX_RETRIES) {
        return response;
      }

      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after")
      );
      try {
        await response.body?.cancel();
      } catch {
        // Body already settled; nothing to clean up.
      }
      const delayMs = computeBackoffDelay(attempt, retryAfterMs);
      if (delayMs >= totalDeadline - Date.now()) {
        lastError = new Error("LLM request exceeded total retry deadline");
        break;
      }
      recordLlmRetry();
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status}`
      );
      await sleep(delayMs);
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_MAX_RETRIES) throw error;
      const delayMs = computeBackoffDelay(attempt);
      if (delayMs >= totalDeadline - Date.now()) {
        throw new Error("LLM request exceeded total retry deadline");
      }
      recordLlmRetry();
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error`
      );
      await sleep(delayMs);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("LLM request failed after exhausting retries");
};

const stringifyMessageContent = (content: InvokeResult["choices"][number]["message"]["content"]): string => {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && "text" in part ? String(part.text ?? "") : ""))
    .join("")
    .trim();
};

export function normalizeMaxTokens(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error("maxTokens must be a positive safe integer");
  }
  return value;
}

export function resolveMaxTokens(input: Pick<InvokeParams, "maxTokens" | "max_tokens">): number | undefined {
  return normalizeMaxTokens(input.max_tokens ?? input.maxTokens);
}

export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  assertApiKey();

  const {
    messages,
    tools,
    toolChoice,
    tool_choice,
    outputSchema,
    output_schema,
    responseFormat,
    response_format,
    model,
    thinking,
    reasoning,
    maxTokens,
    max_tokens,
  } = params;

  const payload: Record<string, unknown> = {
    messages: messages.map(normalizeMessage),
  };

  const resolvedModel = resolveDefaultModel(model);
  if (resolvedModel) {
    payload.model = resolvedModel;
  }

  if (resolvedModel && /gpt-oss/i.test(resolvedModel)) {
    payload.reasoning_effort = "low";
    if (typeof (max_tokens ?? maxTokens) !== "number") {
      payload.max_tokens = 1024;
    }
  }

  if (tools && tools.length > 0) {
    payload.tools = tools;
  }

  const normalizedToolChoice = normalizeToolChoice(
    toolChoice || tool_choice,
    tools
  );
  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }

  const resolvedMaxTokens = resolveMaxTokens({ maxTokens, max_tokens });
  if (resolvedMaxTokens !== undefined) payload.max_tokens = resolvedMaxTokens;

  if (thinking) {
    payload.thinking = thinking;
  }
  if (reasoning) {
    payload.reasoning = reasoning;
  }

  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat,
    response_format,
    outputSchema,
    output_schema,
  });

  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }

  const config = resolveLlmConfig(model);
  const startedAt = Date.now();
  let response: Response;
  try {
    response = await withLlmConcurrencyLimit(() => fetchWithBackoff(config.chatUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${forgeApiKey()}`,
      },
      body: JSON.stringify(payload),
    }));
  } catch (error) {
    recordLlmFailure(null, Date.now() - startedAt);
    throw error;
  }

  if (!response.ok) {
    // Provider bodies may contain echoed prompts, request metadata, or credentials.
    // Keep operational errors limited to the HTTP status; never serialize the body.
    try {
      await response.body?.cancel();
    } catch {
      // The body may already be consumed or closed.
    }
    recordLlmFailure(response.status, Date.now() - startedAt);
    throw new Error(`LLM invoke failed: HTTP ${response.status}`);
  }

  const result = (await response.json()) as InvokeResult;
  const first = result.choices?.[0]?.message;
  if (first && typeof first.content !== "string") {
    first.content = stringifyMessageContent(first.content);
  }
  recordLlmSuccess(Date.now() - startedAt);
  if (result.usage) {
    console.info("[LLM] provider usage", {
      model: result.model || resolvedModel || "unknown",
      promptTokens: result.usage.prompt_tokens,
      completionTokens: result.usage.completion_tokens,
      totalTokens: result.usage.total_tokens,
    });
  }
  return result;
}

export type ModelInfo = {
  id: string;
  object: string;
  created: number;
  owned_by: string;
};

export type ModelsResponse = {
  object: string;
  data: ModelInfo[];
};

export async function listLLMModels(): Promise<ModelsResponse> {
  assertApiKey();

  const url = resolveLlmConfig().modelsUrl;

  const response = await withLlmConcurrencyLimit(() => fetchWithBackoff(url, {
    headers: { authorization: `Bearer ${forgeApiKey()}` },
  }));

  if (!response.ok) {
    // Provider bodies are untrusted and may contain sensitive diagnostic data.
    try {
      await response.body?.cancel();
    } catch {
      // The body may already be consumed or closed.
    }
    recordLlmFailure(response.status);
    throw new Error(`List LLM models failed: HTTP ${response.status}`);
  }

  return (await response.json()) as ModelsResponse;
}
