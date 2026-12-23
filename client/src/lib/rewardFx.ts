export type RewardBurst = {
  id: string;
  sky444t?: number;
  xp?: number;
  label?: string;
};

type Listener = (burst: RewardBurst) => void;

const listeners = new Set<Listener>();

export function subscribeRewardBursts(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitRewardBurst(input: { sky444t?: number; xp?: number; label?: string }) {
  const sky444t = input.sky444t && input.sky444t > 0 ? input.sky444t : undefined;
  const xp = input.xp && input.xp > 0 ? input.xp : undefined;
  if (!sky444t && !xp && !input.label) return;
  const burst: RewardBurst = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sky444t,
    xp,
    label: input.label,
  };
  for (const listener of listeners) listener(burst);
}

export const ONBOARDING_HOPE_KEY = "skycoin4444.onboarding.hopeAsked";
export const ONBOARDING_SHOP_KEY = "skycoin4444.onboarding.shopVisited";
export const ONBOARDING_DISMISS_KEY = "skycoin4444.onboarding.dismissed";

export function markOnboardingFlag(key: string) {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Ignore private-mode storage failures.
  }
}

export function readOnboardingFlag(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
