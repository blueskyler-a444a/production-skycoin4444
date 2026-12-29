import {
  EASTER_EGG_FOUND_STORAGE_KEY,
  EASTER_EGG_KEYS,
  isEasterEggKey,
  type EasterEggKey,
} from "@shared/sprint80";

type FoundListener = () => void;

const listeners = new Set<FoundListener>();
let memoryFound: EasterEggKey[] = [];

function readFound(): EasterEggKey[] {
  if (typeof window === "undefined") return memoryFound;
  try {
    const raw = window.localStorage.getItem(EASTER_EGG_FOUND_STORAGE_KEY);
    if (!raw) return memoryFound;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return memoryFound;
    return parsed.filter((value): value is EasterEggKey => typeof value === "string" && isEasterEggKey(value));
  } catch {
    return memoryFound;
  }
}

export function listFoundEasterEggs(): EasterEggKey[] {
  return EASTER_EGG_KEYS.filter((key) => readFound().includes(key));
}

export function hasFoundEasterEgg(eggKey: EasterEggKey) {
  return readFound().includes(eggKey);
}

export function markEasterEggFound(eggKey: EasterEggKey) {
  const next = Array.from(new Set([...readFound(), eggKey]));
  memoryFound = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(EASTER_EGG_FOUND_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore private-mode storage failures.
    }
    window.dispatchEvent(new CustomEvent("sky:easter-found", { detail: eggKey }));
  }
  for (const listener of listeners) listener();
  return listFoundEasterEggs();
}

export function subscribeFoundEasterEggs(listener: FoundListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetFoundEasterEggsForTests() {
  memoryFound = [];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(EASTER_EGG_FOUND_STORAGE_KEY);
    } catch {
      // Ignore private-mode storage failures.
    }
  }
  for (const listener of listeners) listener();
}
