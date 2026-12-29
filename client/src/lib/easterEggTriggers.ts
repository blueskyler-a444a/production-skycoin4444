import { matchEasterEggTrigger, matchKonamiVariant, type EasterEggKey } from "@shared/sprint80";

export const LOGO_KIDS_TAPS = 4;
export const LOGO_SUMMER_TAPS = 7;
export const STAR_KAYLEE_TAPS = 4;
export const STAR_ALEXIS_TAPS = 7;
export const MOON_LUNA_TAPS = 4;
export const TAP_WINDOW_MS = 3200;
export const TAP_SETTLE_MS = 720;

export function recordTap(stamps: number[], now: number, windowMs = TAP_WINDOW_MS) {
  return [...stamps.filter((stamp) => now - stamp < windowMs), now];
}

export function eggFromTypedBuffer(buffer: string): EasterEggKey | null {
  return matchEasterEggTrigger(buffer);
}

export function eggFromKonami(sequence: string[]): EasterEggKey | null {
  return matchKonamiVariant(sequence);
}

export function resolveLogoTapEgg(count: number): EasterEggKey | null {
  if (count >= LOGO_SUMMER_TAPS) return "summer";
  if (count >= LOGO_KIDS_TAPS) return "kids";
  return null;
}

export function resolveStarTapEgg(count: number): EasterEggKey | null {
  if (count >= STAR_ALEXIS_TAPS) return "alexis";
  if (count >= STAR_KAYLEE_TAPS) return "kaylee";
  return null;
}

export function resolveMoonTapEgg(count: number, darkMode: boolean): EasterEggKey | null {
  if (!darkMode) return null;
  if (count >= MOON_LUNA_TAPS) return "luna";
  return null;
}

export function isDarkModeActive() {
  if (typeof document === "undefined") return true;
  const root = document.documentElement;
  return root.classList.contains("dark") || root.classList.contains("cyber") || !root.classList.contains("light");
}
