const STORAGE_KEY = "skycoin.lowPower";
export const LOW_POWER_EVENT = "skycoin-low-power";

export function readLowPower(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "1") return true;
  } catch {
    /* ignore */
  }
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function applyLowPower(enabled: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("low-power", enabled);
  document.documentElement.dataset.lowPower = enabled ? "1" : "0";
}

export function setLowPower(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
  applyLowPower(enabled);
  window.dispatchEvent(new Event(LOW_POWER_EVENT));
}

export function initLowPower() {
  applyLowPower(readLowPower());
}
