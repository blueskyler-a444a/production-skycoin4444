export const GROQ_LLAMA_31_8B_INSTANT = {
  model: "llama-3.1-8b-instant",
  inputUsdPerMillion: 0.05,
  outputUsdPerMillion: 0.08,
} as const;

export const DEFAULT_AI_MARGIN_MULTIPLIER = 1.25;
export const STARTER_AI_CREDIT_MICRO_USD = 100_000; // $0.10 free starter balance
export const MICRO_USD_PER_USD = 1_000_000;

export type ProviderTokenPricing = {
  model: string;
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
};

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  source: "provider" | "estimate" | "mixed";
};

export function estimateTokensFromText(text: string): number {
  const chars = Math.max(0, text.length);
  return chars === 0 ? 0 : Math.ceil(chars / 4);
}

export function resolveTokenUsage(input: {
  promptText: string;
  completionText: string;
  providerUsage?: { prompt_tokens?: number; completion_tokens?: number } | null;
}): TokenUsage {
  const prompt = input.providerUsage?.prompt_tokens;
  const completion = input.providerUsage?.completion_tokens;
  const hasPrompt = Number.isFinite(prompt) && (prompt ?? -1) >= 0;
  const hasCompletion = Number.isFinite(completion) && (completion ?? -1) >= 0;
  return {
    inputTokens: hasPrompt ? Math.floor(prompt ?? 0) : estimateTokensFromText(input.promptText),
    outputTokens: hasCompletion ? Math.floor(completion ?? 0) : estimateTokensFromText(input.completionText),
    source: hasPrompt && hasCompletion ? "provider" : hasPrompt || hasCompletion ? "mixed" : "estimate",
  };
}

export function providerTokenCostUsd(
  usage: Pick<TokenUsage, "inputTokens" | "outputTokens">,
  pricing: ProviderTokenPricing,
): number {
  assertValidTokenCounts(usage);
  if (!pricing || typeof pricing.model !== "string" || !pricing.model.trim()) {
    throw new Error("Provider pricing model is required");
  }
  for (const [field, value] of [
    ["inputUsdPerMillion", pricing.inputUsdPerMillion],
    ["outputUsdPerMillion", pricing.outputUsdPerMillion],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Provider pricing ${field} must be finite and non-negative`);
    }
  }
  const input = (usage.inputTokens / 1_000_000) * pricing.inputUsdPerMillion;
  const output = (usage.outputTokens / 1_000_000) * pricing.outputUsdPerMillion;
  const total = input + output;
  if (!Number.isFinite(total)) throw new Error("Provider token cost exceeds finite numeric range");
  return total;
}

export function groqProviderCostUsd(usage: Pick<TokenUsage, "inputTokens" | "outputTokens">): number {
  return providerTokenCostUsd(usage, GROQ_LLAMA_31_8B_INSTANT);
}

export function billedCostUsd(providerCostUsd: number, marginMultiplier = DEFAULT_AI_MARGIN_MULTIPLIER): number {
  if (!Number.isFinite(providerCostUsd) || providerCostUsd < 0) {
    throw new Error("Provider cost must be a non-negative number");
  }
  if (!Number.isFinite(marginMultiplier) || marginMultiplier < 1) {
    throw new Error("AI margin multiplier must be at least 1");
  }
  return providerCostUsd * marginMultiplier;
}

export function assertValidTokenCounts(usage: Pick<TokenUsage, "inputTokens" | "outputTokens">): void {
  for (const field of ["inputTokens", "outputTokens"] as const) {
    const value = usage[field];
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error(`Token usage ${field} must be a non-negative safe integer`);
    }
  }
}

export function usdToMicroUsd(usd: number): number {
  if (!Number.isFinite(usd) || usd < 0) {
    throw new Error("USD amount must be finite and non-negative");
  }
  const microUsd = Math.ceil(usd * MICRO_USD_PER_USD);
  if (!Number.isSafeInteger(microUsd)) throw new Error("USD amount exceeds safe micro-USD precision");
  return Math.max(1, microUsd);
}

export function microUsdToUsd(microUsd: number): number {
  if (!Number.isSafeInteger(microUsd) || microUsd < 0) {
    throw new Error("Micro-USD amount must be a non-negative safe integer");
  }
  return microUsd / MICRO_USD_PER_USD;
}

export function formatUsdTiny(usd: number): string {
  if (usd >= 0.01) return `$${usd.toFixed(4)}`;
  if (usd >= 0.0001) return `$${usd.toFixed(6)}`;
  return `$${usd.toFixed(8)}`;
}

export function meterHopeAiTurn(input: {
  promptText: string;
  completionText: string;
  providerUsage?: { prompt_tokens?: number; completion_tokens?: number } | null;
  marginMultiplier?: number;
  pricing?: ProviderTokenPricing;
}) {
  const usage = resolveTokenUsage(input);
  const pricing = input.pricing ?? GROQ_LLAMA_31_8B_INSTANT;
  const providerCostUsd = providerTokenCostUsd(usage, pricing);
  const billedUsd = billedCostUsd(providerCostUsd, input.marginMultiplier ?? DEFAULT_AI_MARGIN_MULTIPLIER);
  const billedMicroUsd = usdToMicroUsd(billedUsd);
  return {
    usage,
    providerCostUsd,
    billedUsd,
    billedMicroUsd,
    marginMultiplier: input.marginMultiplier ?? DEFAULT_AI_MARGIN_MULTIPLIER,
    pricingModel: pricing.model,
    pricingSnapshot: {
      model: pricing.model,
      inputUsdPerMillion: pricing.inputUsdPerMillion,
      outputUsdPerMillion: pricing.outputUsdPerMillion,
    },
    displayCost: formatUsdTiny(billedUsd),
  };
}

function sumSafeIntegers(values: number[], label: string): number {
  let total = 0;
  for (const value of values) {
    total += value;
    if (!Number.isSafeInteger(total)) {
      throw new Error(`${label} exceeds safe integer precision`);
    }
  }
  return total;
}

function sumFiniteNonNegative(values: number[], label: string): number {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!Number.isFinite(total) || total < 0) {
    throw new Error(`${label} exceeds finite numeric range`);
  }
  return total;
}

export function unitEconomicsFromEvents(events: Array<{
  inputTokens: number;
  outputTokens: number;
  providerCostUsd: number;
  billedMicroUsd: number;
}>) {
  for (const event of events) {
    assertValidTokenCounts(event);
    if (!Number.isFinite(event.providerCostUsd) || event.providerCostUsd < 0) {
      throw new Error("Provider cost must be finite and non-negative");
    }
    if (!Number.isSafeInteger(event.billedMicroUsd) || event.billedMicroUsd < 0) {
      throw new Error("Billed micro-USD must be a non-negative safe integer");
    }
  }
  const totalInputTokens = sumSafeIntegers(events.map((event) => event.inputTokens), "Input token total");
  const totalOutputTokens = sumSafeIntegers(events.map((event) => event.outputTokens), "Output token total");
  const totalTokens = sumSafeIntegers([totalInputTokens, totalOutputTokens], "Total token count");
  const estimatedGroqCostUsd = sumFiniteNonNegative(events.map((event) => event.providerCostUsd), "Provider cost total");
  const billedMicroUsd = sumSafeIntegers(events.map((event) => event.billedMicroUsd), "Billed micro-USD total");
  const billedUsd = microUsdToUsd(billedMicroUsd);
  return {
    requestCount: events.length,
    totalTokens,
    totalInputTokens,
    totalOutputTokens,
    estimatedGroqCostUsd,
    billedUsd,
    billedMicroUsd,
    netMarginUsd: billedUsd - estimatedGroqCostUsd,
  };
}
