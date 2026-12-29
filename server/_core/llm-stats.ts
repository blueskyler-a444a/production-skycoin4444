export type LlmRuntimeStats = {
  configured: boolean;
  model: string;
  requestedModel: string;
  remappedFrom: string | null;
  providerHost: string;
  keySource: string;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastFailureStatus: number | null;
  successCount: number;
  failureCount: number;
  fallbackCount: number;
  fallbackRate: number;
};

const stats = {
  lastSuccessAt: null as number | null,
  lastFailureAt: null as number | null,
  lastFailureStatus: null as number | null,
  successCount: 0,
  failureCount: 0,
  fallbackCount: 0,
};

export function recordLlmSuccess() {
  stats.successCount += 1;
  stats.lastSuccessAt = Date.now();
}

export function recordLlmFailure(status?: number | null) {
  stats.failureCount += 1;
  stats.lastFailureAt = Date.now();
  stats.lastFailureStatus = typeof status === "number" ? status : null;
}

export function recordLlmFallback() {
  stats.fallbackCount += 1;
}

export function resetLlmStatsForTests() {
  stats.lastSuccessAt = null;
  stats.lastFailureAt = null;
  stats.lastFailureStatus = null;
  stats.successCount = 0;
  stats.failureCount = 0;
  stats.fallbackCount = 0;
}

export function getLlmRuntimeStats(config: {
  configured: boolean;
  model: string;
  requestedModel: string;
  remappedFrom: string | null;
  providerHost: string;
  keySource: string;
}): LlmRuntimeStats {
  const denom = stats.successCount + stats.fallbackCount;
  return {
    configured: config.configured,
    model: config.model,
    requestedModel: config.requestedModel,
    remappedFrom: config.remappedFrom,
    providerHost: config.providerHost,
    keySource: config.keySource,
    lastSuccessAt: stats.lastSuccessAt ? new Date(stats.lastSuccessAt).toISOString() : null,
    lastFailureAt: stats.lastFailureAt ? new Date(stats.lastFailureAt).toISOString() : null,
    lastFailureStatus: stats.lastFailureStatus,
    successCount: stats.successCount,
    failureCount: stats.failureCount,
    fallbackCount: stats.fallbackCount,
    fallbackRate: denom === 0 ? 0 : Number((stats.fallbackCount / denom).toFixed(4)),
  };
}
