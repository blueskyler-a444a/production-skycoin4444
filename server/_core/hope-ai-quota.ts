/** Pure HOPE AI daily quota policy. No database, billing, or provider side effects. */
export type HopeAiQuotaLimits = {
  maxRequestsPerDay: number;
  maxTokensPerDay: number;
  maxTokensPerRequest: number;
};

export type HopeAiQuotaSnapshot = {
  requestsUsed: number;
  tokensUsed: number;
  requestedInputTokens: number;
  requestedOutputTokens: number;
  now?: Date;
  limits: HopeAiQuotaLimits;
};

export type HopeAiQuotaDecision = {
  allowed: boolean;
  reason: "allowed" | "daily_request_limit" | "daily_token_limit" | "request_token_limit";
  requestsRemaining: number;
  tokensRemaining: number;
  resetAt: Date;
};

function validCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function nextUtcDay(now: Date): Date {
  const reset = new Date(now);
  reset.setUTCHours(24, 0, 0, 0);
  return reset;
}

/**
 * Evaluates one prospective request against a UTC-day usage snapshot.
 * Input token counts must come from a trusted server-side tokenizer; never trust
 * token estimates or tier limits supplied by a browser client.
 */
export function evaluateHopeAiDailyQuota(snapshot: HopeAiQuotaSnapshot): HopeAiQuotaDecision {
  const { limits } = snapshot;
  const counts = [snapshot.requestsUsed, snapshot.tokensUsed, snapshot.requestedInputTokens, snapshot.requestedOutputTokens,
    limits.maxRequestsPerDay, limits.maxTokensPerDay, limits.maxTokensPerRequest];
  if (!counts.every(validCount) || limits.maxRequestsPerDay < 1 || limits.maxTokensPerDay < 1 || limits.maxTokensPerRequest < 1) {
    throw new Error("HOPE AI quota values must be non-negative safe integers and limits must be positive");
  }
  const now = snapshot.now ?? new Date();
  if (!Number.isFinite(now.getTime())) throw new Error("HOPE AI quota clock value is invalid");
  const requestedTokens = snapshot.requestedInputTokens + snapshot.requestedOutputTokens;
  const requestsRemaining = Math.max(0, limits.maxRequestsPerDay - snapshot.requestsUsed);
  const tokensRemaining = Math.max(0, limits.maxTokensPerDay - snapshot.tokensUsed);
  const resetAt = nextUtcDay(now);
  let reason: HopeAiQuotaDecision["reason"] = "allowed";
  if (requestedTokens > limits.maxTokensPerRequest) reason = "request_token_limit";
  else if (snapshot.requestsUsed >= limits.maxRequestsPerDay) reason = "daily_request_limit";
  else if (requestedTokens > tokensRemaining) reason = "daily_token_limit";
  return { allowed: reason === "allowed", reason, requestsRemaining, tokensRemaining, resetAt };
}
