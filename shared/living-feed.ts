/** Living-feed pacing: Poisson gaps, CST time-of-day curves, bursts, and lulls. */

export type LivingCadence = "chill" | "normal" | "lively";

export const LIVING_CADENCE_LAMBDA: Record<LivingCadence, number> = {
  chill: 1.1,
  normal: 2.4,
  lively: 4.6,
};

export const LIVING_RATE_CAPS: Record<LivingCadence, { perHour: number; perDay: number }> = {
  chill: { perHour: 3, perDay: 22 },
  normal: { perHour: 6, perDay: 56 },
  lively: { perHour: 12, perDay: 110 },
};

export const REPLY_DELAY_MIN_MS = 30_000;
export const REPLY_DELAY_MAX_MS = 20 * 60_000;
export const USER_REPLY_COOLDOWN_MS = 45 * 60_000;
export const USER_REPLY_HOURLY_CAP = 2;

export function hourInCst(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  return Number(parts.find(part => part.type === "hour")?.value ?? 0);
}

/** Relative posting intensity. Late night CST is quiet; evenings are busiest. */
export function timeOfDayIntensity(now: Date = new Date()): number {
  const hour = hourInCst(now);
  if (hour >= 0 && hour < 6) return 0.28;
  if (hour >= 6 && hour < 9) return 0.62;
  if (hour >= 9 && hour < 12) return 0.95;
  if (hour >= 12 && hour < 17) return 1.15;
  if (hour >= 17 && hour < 22) return 1.85;
  return 0.72;
}

export function postsPerHour(cadence: LivingCadence, now: Date = new Date()): number {
  return Math.max(0.12, LIVING_CADENCE_LAMBDA[cadence] * timeOfDayIntensity(now));
}

export function poissonDelayMs(
  cadence: LivingCadence,
  rng: () => number = Math.random,
  now: Date = new Date(),
): number {
  const lambda = postsPerHour(cadence, now);
  const u = Math.min(0.999999, Math.max(1e-9, rng()));
  const raw = (-Math.log(1 - u) / lambda) * 3_600_000;
  const jitter = 0.82 + rng() * 0.4;
  const delayed = Math.round(raw * jitter);
  return Math.min(3 * 3_600_000, Math.max(45_000, delayed));
}

export function applyBurstOrLull(
  delayMs: number,
  rng: () => number = Math.random,
): { delayMs: number; mood: "burst" | "lull" | "steady" } {
  const roll = rng();
  if (roll < 0.12) return { delayMs: Math.max(20_000, Math.round(delayMs * 0.28)), mood: "burst" };
  if (roll < 0.24) return { delayMs: Math.round(delayMs * 2.35), mood: "lull" };
  return { delayMs, mood: "steady" };
}

export function nextLivingDelayMs(
  cadence: LivingCadence,
  rng: () => number = Math.random,
  now: Date = new Date(),
): { delayMs: number; mood: "burst" | "lull" | "steady" } {
  return applyBurstOrLull(poissonDelayMs(cadence, rng, now), rng);
}

export function replyDelayMs(rng: () => number = Math.random): number {
  const u = Math.min(0.999, Math.max(0, rng()));
  const skewed = Math.pow(u, 1.35);
  return Math.round(REPLY_DELAY_MIN_MS + skewed * (REPLY_DELAY_MAX_MS - REPLY_DELAY_MIN_MS));
}

export function reactionDelayMs(rng: () => number = Math.random): number {
  return Math.round(45_000 + rng() * 14 * 60_000);
}

export function withinLivingRateLimit(
  timestamps: Array<Date | number>,
  cadence: LivingCadence,
  now = Date.now(),
): boolean {
  const caps = LIVING_RATE_CAPS[cadence];
  const times = timestamps.map(value => (value instanceof Date ? value.getTime() : value));
  const hourCount = times.filter(ts => now - ts < 60 * 60_000).length;
  const dayCount = times.filter(ts => now - ts < 24 * 60 * 60_000).length;
  return hourCount < caps.perHour && dayCount < caps.perDay;
}

export function canReplyToUser(input: {
  recentReplyAts: Array<Date | number>;
  now?: number;
}): boolean {
  const now = input.now ?? Date.now();
  const times = input.recentReplyAts.map(value => (value instanceof Date ? value.getTime() : value));
  if (times.some(ts => now - ts < USER_REPLY_COOLDOWN_MS) && times.filter(ts => now - ts < 60 * 60_000).length >= USER_REPLY_HOURLY_CAP) {
    return false;
  }
  return times.filter(ts => now - ts < 60 * 60_000).length < USER_REPLY_HOURLY_CAP;
}

export function tokenizePost(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(token => token.length > 2);
}

export function jaccardSimilarity(a: string, b: string): number {
  const left = new Set(tokenizePost(a));
  const right = new Set(tokenizePost(b));
  if (left.size === 0 && right.size === 0) return 1;
  let overlap = 0;
  for (const token of left) if (right.has(token)) overlap += 1;
  return overlap / Math.max(1, left.size + right.size - overlap);
}

export function isSimilarPost(content: string, recent: string[], threshold = 0.72): boolean {
  return recent.some(item => jaccardSimilarity(content, item) >= threshold);
}

export function pickPostLength(rng: () => number = Math.random): "one-liner" | "short" | "long" {
  const roll = rng();
  if (roll < 0.38) return "one-liner";
  if (roll < 0.86) return "short";
  return "long";
}

export function lengthHint(kind: "one-liner" | "short" | "long"): string {
  if (kind === "one-liner") return "Write a one-liner, under 90 characters.";
  if (kind === "long") return "Write a slightly longer take, 3-5 casual sentences. Still no essay.";
  return "Write a short take, 1-2 sentences.";
}
