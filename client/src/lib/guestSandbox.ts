import { GUEST_SANDBOX_STORAGE_KEY } from "@shared/guest-sandbox";

export type GuestSandboxCache = {
  token: string;
  nonce: string;
  spinsUsed: number;
  pendingWinnings: number;
  charityPoints: number;
};

export function readGuestSandboxCache(): GuestSandboxCache | null {
  try {
    const raw = localStorage.getItem(GUEST_SANDBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSandboxCache;
    if (!parsed?.token || !parsed?.nonce) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeGuestSandboxCache(value: GuestSandboxCache) {
  try {
    localStorage.setItem(GUEST_SANDBOX_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private-mode storage failures should not block demo play.
  }
}

export function clearGuestSandboxCache() {
  try {
    localStorage.removeItem(GUEST_SANDBOX_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
