import { log } from "../_core/structured-log";
import {
  generateAndPublishPulse,
  getSkyPulseRuntime,
  listPulseTimestamps,
  type SkyPulseCadence,
} from "./skyPulseStore";

export const SKY_PULSE_CADENCE: Record<SkyPulseCadence, { minMs: number; maxMs: number; perHour: number; perDay: number }> = {
  chill: { minMs: 45 * 60_000, maxMs: 90 * 60_000, perHour: 2, perDay: 18 },
  normal: { minMs: 15 * 60_000, maxMs: 35 * 60_000, perHour: 4, perDay: 48 },
  lively: { minMs: 5 * 60_000, maxMs: 15 * 60_000, perHour: 10, perDay: 96 },
};

export function quietHourWeight(now: Date = new Date()): number {
  const hour = now.getUTCHours();
  if (hour >= 2 && hour < 7) return 2.6;
  if (hour >= 0 && hour < 2) return 1.5;
  if (hour >= 22) return 1.25;
  return 1;
}

export function isQuietHour(now: Date = new Date()): boolean {
  const hour = now.getUTCHours();
  return hour >= 2 && hour < 7;
}

export function shouldSkipQuietTick(now: Date = new Date(), rng: () => number = Math.random): boolean {
  if (!isQuietHour(now)) return false;
  return rng() < 0.7;
}

export function jitteredDelayMs(
  cadence: SkyPulseCadence,
  rng: () => number = Math.random,
  now: Date = new Date(),
): number {
  const window = SKY_PULSE_CADENCE[cadence];
  const span = window.maxMs - window.minMs;
  const delay = window.minMs + Math.floor(rng() * (span + 1));
  const weighted = Math.round(delay * quietHourWeight(now));
  const maxQuiet = Math.round(window.maxMs * 2.6);
  return Math.min(maxQuiet, Math.max(window.minMs, weighted));
}

export function withinRateLimit(
  timestamps: Array<Date | number>,
  cadence: SkyPulseCadence,
  now = Date.now(),
): boolean {
  const caps = SKY_PULSE_CADENCE[cadence];
  const times = timestamps.map(value => (value instanceof Date ? value.getTime() : value));
  const hourCount = times.filter(ts => now - ts < 60 * 60_000).length;
  const dayCount = times.filter(ts => now - ts < 24 * 60 * 60_000).length;
  return hourCount < caps.perHour && dayCount < caps.perDay;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;
let started = false;

async function tick() {
  if (running) return;
  running = true;
  try {
    const runtime = await getSkyPulseRuntime();
    if (!runtime.enabled) return;
    if (shouldSkipQuietTick()) {
      log("info", "skypulse.quiet_hours", { hour: new Date().getUTCHours() });
      return;
    }
    const stamps = await listPulseTimestamps();
    if (!withinRateLimit(stamps, runtime.cadence)) {
      log("info", "skypulse.rate_limited", { cadence: runtime.cadence });
      return;
    }
    const result = await generateAndPublishPulse({ surface: "mix" });
    if (!result.success) {
      log("warn", "skypulse.tick_skipped", { error: result.error });
      return;
    }
    log("info", "skypulse.posted", { surface: result.audit.surface, personaId: result.audit.personaId, source: result.audit.source });
  } catch (error) {
    log("error", "skypulse.tick_failed", { message: error instanceof Error ? error.message : String(error) });
  } finally {
    running = false;
  }
}

async function scheduleNext() {
  if (!started) return;
  const runtime = await getSkyPulseRuntime().catch(() => null);
  const cadence = runtime?.cadence ?? "normal";
  const delay = jitteredDelayMs(cadence);
  timer = setTimeout(() => {
    void tick().finally(() => {
      void scheduleNext();
    });
  }, delay);
  if (typeof timer.unref === "function") timer.unref();
}

export function startSkyPulseScheduler() {
  if (started) return;
  if (process.env.SKYPULSE_SCHEDULER === "0") return;
  started = true;
  log("info", "skypulse.scheduler_armed", {
    envEnabled: process.env.ENABLE_SKYPULSE_AUTOPOST === "true",
  });
  void scheduleNext();
}

export function stopSkyPulseScheduler() {
  started = false;
  if (timer) clearTimeout(timer);
  timer = null;
}

export function skyPulseSchedulerState() {
  return { started, running };
}
