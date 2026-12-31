import {
  groqApiKey as resolveSharedApiKey,
  resolveLlmConfig,
  resolveLlmMaxCompletionTokens,
} from "./llm-config";
import { recordLlmFailure, recordLlmSuccess, recordLlmUsage } from "./llm-stats";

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

const withTimeout = (init: FetchInit): FetchInit => {
  if (init.signal) return init;
  return { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
};

const fetchWithBackoff = async (
  url: string,
  init: FetchInit
): Promise<Response> => {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, withTimeout(init));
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
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status}`
      );
      await sleep(computeBackoffDelay(attempt, retryAfterMs));
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_MAX_RETRIES) throw error;
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error`
      );
      await sleep(computeBackoffDelay(attempt));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("LLM request failed after exhausting retries");
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const validateInvokeResult = (value: unknown): InvokeResult => {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !value.id.trim() ||
    typeof value.created !== "number" ||
    !Number.isFinite(value.created) ||
    typeof value.model !== "string" ||
    !value.model.trim() ||
    !Array.isArray(value.choices) ||
    value.choices.length === 0
  ) {
    throw new Error("LLM provider returned an invalid response payload");
  }

  for (const choice of value.choices) {
    if (
      !isRecord(choice) ||
      !Number.isInteger(choice.index) ||
      (typeof choice.finish_reason !== "string" && choice.finish_reason !== null) ||
      !isRecord(choice.message) ||
      choice.message.role !== "assistant" ||
      (typeof choice.message.content !== "string" && !Array.isArray(choice.message.content))
    ) {
      throw new Error("LLM provider returned an invalid response payload");
    }

    if (Array.isArray(choice.message.content) && !choice.message.content.every(part =>
      isRecord(part) &&
      (part.type === "text" || part.type === "image_url" || part.type === "file_url")
    )) {
      throw new Error("LLM provider returned an invalid response payload");
    }

    if (choice.message.tool_calls !== undefined && (
      !Array.isArray(choice.message.tool_calls) ||
      !choice.message.tool_calls.every(call =>
        isRecord(call) &&
        typeof call.id === "string" &&
        call.type === "function" &&
        isRecord(call.function) &&
        typeof call.function.name === "string" &&
        typeof call.function.arguments === "string"
      )
    )) {
      throw new Error("LLM provider returned an invalid response payload");
    }
  }

  if (value.usage !== undefined && (
    !isRecord(value.usage) ||
    !Number.isInteger(value.usage.prompt_tokens) || (value.usage.prompt_tokens as number) < 0 ||
    !Number.isInteger(value.usage.completion_tokens) || (value.usage.completion_tokens as number) < 0 ||
    !Number.isInteger(value.usage.total_tokens) || (value.usage.total_tokens as number) < 0
  )) {
    throw new Error("LLM provider returned an invalid response payload");
  }

  return value as unknown as InvokeResult;
};

const stringifyMessageContent = (content: InvokeResult["choices"][number]["message"]["content"]): string => {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && "text" in part ? String(part.text ?? "") : ""))
    .join("")
    .trim();
};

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

  const resolvedMaxTokens = max_tokens ?? maxTokens;
  if (typeof resolvedMaxTokens === "number") {
    payload.max_tokens = resolvedMaxTokens;
  }
  const cappedMaxTokens = resolveLlmMaxCompletionTokens(
    typeof payload.max_tokens === "number" ? payload.max_tokens : undefined
  );
  if (cappedMaxTokens !== undefined) {
    payload.max_tokens = cappedMaxTokens;
  }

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
  let response: Response;
  try {
    response = await fetchWithBackoff(config.chatUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${forgeApiKey()}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    recordLlmFailure(null);
    throw error;
  }

  if (!response.ok) {
    const errorText = await response.text();
    recordLlmFailure(response.status);
    throw new Error(
      `LLM invoke failed: ${response.status} ${response.statusText} – ${errorText.slice(0, 300)}`
    );
  }

  const result = validateInvokeResult(await response.json());
  const first = result.choices?.[0]?.message;
  if (first && typeof first.content !== "string") {
    first.content = stringifyMessageContent(first.content);
  }
  recordLlmSuccess();
  if (result.usage) recordLlmUsage(result.usage);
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

  const response = await fetchWithBackoff(url, {
    headers: { authorization: `Bearer ${forgeApiKey()}` },
  });

  if (!response.ok) {
    const errorText = await response.text();
    recordLlmFailure(response.status);
    throw new Error(
      `List LLM models failed: ${response.status} ${response.statusText} – ${errorText.slice(0, 300)}`
    );
  }

  return (await response.json()) as ModelsResponse;
}
