let audioCtx: AudioContext | null = null;

const MUTE_KEY = "sky-quick-play-mute";

export function isPlayMuted() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(MUTE_KEY) === "1";
}

export function setPlayMuted(muted: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
}

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function context() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

export function playTone(kind: "tap" | "score" | "combo" | "fail" | "win", muted = isPlayMuted()) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind === "fail" ? "sawtooth" : "square";
  const freq = kind === "win" ? 720 : kind === "combo" ? 540 : kind === "score" ? 420 : kind === "fail" ? 120 : 300;
  osc.frequency.setValueAtTime(freq, now);
  if (kind === "win" || kind === "combo") osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function haptic(pattern: number | number[] = 12) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* ignore unsupported haptics */
  }
}

export function shakeElement(node: HTMLElement | null, reduced = prefersReducedMotion()) {
  if (!node || reduced) return;
  node.classList.remove("quick-play-shake");
  void node.offsetWidth;
  node.classList.add("quick-play-shake");
  window.setTimeout(() => node.classList.remove("quick-play-shake"), 280);
}

export function burstParticles(root: HTMLElement | null, color = "#00ff9d") {
  if (!root || typeof document === "undefined" || prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "quick-play-burst";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 16; i += 1) {
    const bit = document.createElement("span");
    bit.style.setProperty("--dx", `${(Math.random() - 0.5) * 160}px`);
    bit.style.setProperty("--dy", `${-30 - Math.random() * 80}px`);
    bit.style.background = i % 2 === 0 ? color : "#f59e0b";
    layer.appendChild(bit);
  }
  root.appendChild(layer);
  window.setTimeout(() => layer.remove(), 800);
}
