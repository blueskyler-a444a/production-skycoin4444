export const PUSH_PREF_KEYS = ["tips", "dms", "calls", "dating", "boards"] as const;
export type PushPrefKey = (typeof PUSH_PREF_KEYS)[number];

export type PushNotificationPrefs = Record<PushPrefKey, boolean>;

export const DEFAULT_PUSH_PREFS: PushNotificationPrefs = {
  tips: true,
  dms: true,
  calls: true,
  dating: true,
  boards: true,
};

export const PUSH_DEEP_LINKS = {
  tips: "/social",
  dms: "/messages",
  calls: "/messages",
  dating: "/dating",
  boards: "/boards",
  gaming: "/gaming",
  test: "/settings",
} as const;

const ENDPOINT_MAX = 2048;
const KEY_MAX = 256;

export function isSafePushEndpoint(endpoint: string) {
  if (typeof endpoint !== "string") return false;
  const trimmed = endpoint.trim();
  if (trimmed.length < 12 || trimmed.length > ENDPOINT_MAX) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafePushKey(value: string) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > KEY_MAX) return false;
  return /^[A-Za-z0-9_\-+/=]+$/.test(trimmed);
}

export function normalizePushPrefs(input?: Partial<PushNotificationPrefs> | null): PushNotificationPrefs {
  return {
    tips: input?.tips ?? DEFAULT_PUSH_PREFS.tips,
    dms: input?.dms ?? DEFAULT_PUSH_PREFS.dms,
    calls: input?.calls ?? DEFAULT_PUSH_PREFS.calls,
    dating: input?.dating ?? DEFAULT_PUSH_PREFS.dating,
    boards: input?.boards ?? DEFAULT_PUSH_PREFS.boards,
  };
}
