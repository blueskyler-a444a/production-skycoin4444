import { GUEST_PLAY_STORAGE_KEY } from "@shared/guest-play";

export type GuestPlayCache = {
  token: string;
  nonce: string;
  handle: string;
  chips: number;
};

export function readGuestPlayCache(): GuestPlayCache | null {
  try {
    const raw = localStorage.getItem(GUEST_PLAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestPlayCache;
    if (!parsed?.token || !parsed?.nonce) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeGuestPlayCache(value: GuestPlayCache) {
  try {
    localStorage.setItem(GUEST_PLAY_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private-mode storage failures should not block demo play.
  }
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function readMutePreference() {
  try {
    return localStorage.getItem("skycoin4444.guest.mute") === "1";
  } catch {
    return false;
  }
}

export function writeMutePreference(muted: boolean) {
  try {
    localStorage.setItem("skycoin4444.guest.mute", muted ? "1" : "0");
  } catch {
    // Ignore storage failures.
  }
}
