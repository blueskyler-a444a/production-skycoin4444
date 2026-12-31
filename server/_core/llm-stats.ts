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
  lastLatencyMs: number | null;
  averageLatencyMs: number | null;
  latencySampleCount: number;
  retryCount: number;
  activeRequestCount: number;
};

const stats = {
  lastSuccessAt: null as number | null,
  lastFailureAt: null as number | null,
  lastFailureStatus: null as number | null,
  successCount: 0,
  failureCount: 0,
  fallbackCount: 0,
  lastLatencyMs: null as number | null,
  averageLatencyMs: null as number | null,
  latencySampleCount: 0,
  retryCount: 0,
  activeRequestCount: 0,
};

function recordLatency(durationMs?: number) {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs < 0) return;
  const sample = Math.round(durationMs);
  stats.lastLatencyMs = sample;
  stats.latencySampleCount += 1;
  stats.averageLatencyMs = stats.averageLatencyMs === null
    ? sample
    : stats.averageLatencyMs + (sample - stats.averageLatencyMs) / stats.latencySampleCount;
}

export function recordLlmSuccess(durationMs?: number) {
  stats.successCount += 1;
  stats.lastSuccessAt = Date.now();
  recordLatency(durationMs);
}

export function recordLlmFailure(status?: number | null, durationMs?: number) {
  stats.failureCount += 1;
  stats.lastFailureAt = Date.now();
  stats.lastFailureStatus = typeof status === "number" ? status : null;
  recordLatency(durationMs);
}

export function recordLlmRequestStart() {
  stats.activeRequestCount += 1;
}

export function recordLlmRequestEnd() {
  stats.activeRequestCount = Math.max(0, stats.activeRequestCount - 1);
}

export function recordLlmRetry() {
  stats.retryCount += 1;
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
  stats.lastLatencyMs = null;
  stats.averageLatencyMs = null;
  stats.latencySampleCount = 0;
  stats.retryCount = 0;
  stats.activeRequestCount = 0;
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
    lastLatencyMs: stats.lastLatencyMs,
    averageLatencyMs: stats.averageLatencyMs === null ? null : Number(stats.averageLatencyMs.toFixed(2)),
    latencySampleCount: stats.latencySampleCount,
    retryCount: stats.retryCount,
    activeRequestCount: stats.activeRequestCount,
  };
}
