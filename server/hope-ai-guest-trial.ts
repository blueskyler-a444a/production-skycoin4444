import { nanoid } from "nanoid";

export const HOPE_AI_GUEST_TRIAL_LIMIT = 3;
export const HOPE_AI_GUEST_TRIAL_COOKIE = "hope_guest_trial";
const WINDOW_MS = 24 * 60 * 60 * 1000;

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
  return value || null;
}

export function guestTrialKey(ip: string | undefined, cookieHeader: string | undefined): string {
  const cookie = readGuestTrialCookie(cookieHeader);
  if (cookie) return `cookie:${cookie}`;
  return `ip:${(ip ?? "unknown").trim() || "unknown"}`;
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
    sameSite: "lax",
    maxAge: WINDOW_MS,
    path: "/",
  });
  return value;
}

export function peekGuestHopeTrial(key: string) {
  const row = trials.get(key);
  if (!row || row.resetAt <= now()) {
    return { used: 0, remaining: HOPE_AI_GUEST_TRIAL_LIMIT, limit: HOPE_AI_GUEST_TRIAL_LIMIT, exhausted: false };
  }
  const remaining = Math.max(0, HOPE_AI_GUEST_TRIAL_LIMIT - row.used);
  return { used: row.used, remaining, limit: HOPE_AI_GUEST_TRIAL_LIMIT, exhausted: remaining <= 0 };
}

export function consumeGuestHopeTrial(key: string) {
  const current = peekGuestHopeTrial(key);
  if (current.exhausted) return current;
  const resetAt = trials.get(key)?.resetAt && (trials.get(key)?.resetAt ?? 0) > now()
    ? trials.get(key)!.resetAt
    : now() + WINDOW_MS;
  const used = current.used + 1;
  trials.set(key, { used, resetAt });
  return peekGuestHopeTrial(key);
}

export function resetGuestHopeTrialForTests() {
  trials.clear();
}
