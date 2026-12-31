import { nanoid } from "nanoid";

export const HOPE_AI_GUEST_TRIAL_LIMIT = 3;
export const HOPE_AI_GUEST_TRIAL_COOKIE = "hope_guest_trial";
const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_TRIAL_ENTRIES = 10_000;
const MAX_TRIAL_KEY_LENGTH = 256;

type TrialRow = { used: number; resetAt: number };

const trials = new Map<string, TrialRow>();

function now() {
  return Date.now();
}

export function readGuestTrialCookie(cookieHeader: string | undefined): string | null {
  const cookie = (cookieHeader ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${HOPE_AI_GUEST_TRIAL_COOKIE}=`));
  if (!cookie) return null;
  const value = cookie.slice(HOPE_AI_GUEST_TRIAL_COOKIE.length + 1).trim();
  return /^[A-Za-z0-9_-]{1,128}$/.test(value) ? value : null;
}

export function guestTrialKey(ip: string | undefined, cookieHeader: string | undefined): string {
  const cookie = readGuestTrialCookie(cookieHeader);
  if (cookie) return `cookie:${cookie}`;
  const normalizedIp = (ip ?? "unknown").trim() || "unknown";
  return `ip:${normalizedIp.length <= 128 ? normalizedIp : "unknown"}`;
}

export function ensureGuestTrialCookie(
  cookieHeader: string | undefined,
  setCookie?: (name: string, value: string, options: Record<string, unknown>) => void,
): string {
  const existing = readGuestTrialCookie(cookieHeader);
  if (existing) return existing;
  const value = nanoid(16);
  setCookie?.(HOPE_AI_GUEST_TRIAL_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: WINDOW_MS,
    path: "/",
  });
  return value;
}

function safeTrialKey(key: string): string {
  const normalized = typeof key === "string" ? key.trim() : "";
  return normalized.length > 0 && normalized.length <= MAX_TRIAL_KEY_LENGTH ? normalized : "invalid-guest-trial-key";
}

function pruneExpiredTrials(timestamp: number) {
  for (const [key, row] of trials) {
    if (row.resetAt <= timestamp) trials.delete(key);
  }
}

function makeRoomForTrial() {
  if (trials.size < MAX_TRIAL_ENTRIES) return;
  let oldestKey: string | undefined;
  let earliestReset = Number.POSITIVE_INFINITY;
  for (const [key, row] of trials) {
    if (row.resetAt < earliestReset) {
      earliestReset = row.resetAt;
      oldestKey = key;
    }
  }
  if (oldestKey !== undefined) trials.delete(oldestKey);
}

export function peekGuestHopeTrial(key: string) {
  const row = trials.get(safeTrialKey(key));
  if (!row || row.resetAt <= now()) {
    return { used: 0, remaining: HOPE_AI_GUEST_TRIAL_LIMIT, limit: HOPE_AI_GUEST_TRIAL_LIMIT, exhausted: false };
  }
  const remaining = Math.max(0, HOPE_AI_GUEST_TRIAL_LIMIT - row.used);
  return { used: row.used, remaining, limit: HOPE_AI_GUEST_TRIAL_LIMIT, exhausted: remaining <= 0 };
}

export function consumeGuestHopeTrial(key: string) {
  const timestamp = now();
  pruneExpiredTrials(timestamp);
  const normalizedKey = safeTrialKey(key);
  const current = peekGuestHopeTrial(normalizedKey);
  if (current.exhausted) return current;
  const existing = trials.get(normalizedKey);
  const resetAt = existing && existing.resetAt > timestamp ? existing.resetAt : timestamp + WINDOW_MS;
  const used = current.used + 1;
  if (!existing) makeRoomForTrial();
  trials.set(normalizedKey, { used, resetAt });
  return peekGuestHopeTrial(normalizedKey);
}

export function resetGuestHopeTrialForTests() {
  trials.clear();
}
