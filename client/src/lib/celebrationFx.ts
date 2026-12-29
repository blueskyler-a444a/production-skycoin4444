export const CELEBRATION_SOUND_KEY = "skycoin4444.celebration.sound";
export const CELEBRATION_EVENT = "sky:celebration";

export const CELEBRATION_KINDS = ["tip", "wheel", "arcade-win", "boss-unlock", "dating-match", "charity-goal", "keepsake"] as const;
export type CelebrationKind = (typeof CELEBRATION_KINDS)[number];

type SoundListener = () => void;

const soundListeners = new Set<SoundListener>();
let soundEnabledCache: boolean | null = null;
let audioCtx: AudioContext | null = null;

const TONE_STEPS: Record<CelebrationKind, number[]> = {
  tip: [523.25, 659.25, 783.99],
  wheel: [392, 493.88, 587.33, 783.99],
  "arcade-win": [440, 554.37, 659.25, 880],
  "boss-unlock": [349.23, 440, 523.25, 698.46],
  "dating-match": [587.33, 739.99, 880],
  "charity-goal": [392, 523.25, 659.25, 783.99],
  keepsake: [392, 493.88, 587.33],
};

function readStoredSound(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CELEBRATION_SOUND_KEY) === "1";
  } catch {
    return false;
  }
}

export function isSoundEnabled() {
  if (soundEnabledCache == null) soundEnabledCache = readStoredSound();
  return soundEnabledCache;
}

export function setSoundEnabled(enabled: boolean) {
  soundEnabledCache = enabled;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CELEBRATION_SOUND_KEY, enabled ? "1" : "0");
    } catch {
      // Ignore private-mode storage failures.
    }
  }
  for (const listener of soundListeners) listener();
}

export function subscribeSoundEnabled(listener: SoundListener) {
  soundListeners.add(listener);
  return () => {
    soundListeners.delete(listener);
  };
}

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function audioContext() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

export function playCelebrationSound(kind: CelebrationKind) {
  if (!isSoundEnabled()) return false;
  const ctx = audioContext();
  if (!ctx) return false;
  const steps = TONE_STEPS[kind];
  const now = ctx.currentTime;
  steps.forEach((frequency, index) => {
    const start = now + index * 0.07;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === "arcade-win" ? "square" : "triangle";
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.18);
  });
  return true;
}

export function burstCelebration(root: HTMLElement | null, kind: CelebrationKind = "tip") {
  if (!root || typeof document === "undefined" || prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "celebration-burst";
  layer.setAttribute("aria-hidden", "true");
  layer.dataset.kind = kind;
  const colors = kind === "dating-match"
    ? ["#fb7185", "#f59e0b"]
    : kind === "boss-unlock"
      ? ["#00ff9d", "#f59e0b"]
      : kind === "charity-goal"
        ? ["#fb7185", "#f59e0b", "#00ff9d"]
        : kind === "keepsake"
          ? ["#f59e0b", "#fb7185"]
          : ["#00ff9d", "#22d3ee"];
  for (let i = 0; i < 16; i += 1) {
    const bit = document.createElement("span");
    bit.style.setProperty("--dx", `${(Math.random() - 0.5) * 160}px`);
    bit.style.setProperty("--dy", `${-36 - Math.random() * 88}px`);
    bit.style.background = colors[i % colors.length];
    layer.appendChild(bit);
  }
  root.appendChild(layer);
  window.setTimeout(() => layer.remove(), 900);
}

export function celebrate(kind: CelebrationKind, root?: HTMLElement | null) {
  playCelebrationSound(kind);
  burstCelebration(root ?? (typeof document === "undefined" ? null : document.body), kind);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CELEBRATION_EVENT, { detail: { kind } }));
  }
}

export function resetCelebrationFxForTests() {
  soundEnabledCache = null;
  audioCtx = null;
}
