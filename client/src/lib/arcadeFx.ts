import { isSoundEnabled, prefersReducedMotion } from "@/lib/celebrationFx";

let audioCtx: AudioContext | null = null;

function context() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

export function playArcadeTone(kind: "click" | "win" | "lose" | "quest", enabled: boolean) {
  if (!enabled || !isSoundEnabled()) return;
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  const freq = kind === "win" ? 660 : kind === "lose" ? 140 : kind === "quest" ? 520 : 320;
  osc.frequency.setValueAtTime(freq, now);
  if (kind === "win") osc.frequency.exponentialRampToValueAtTime(990, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function burstConfetti(root: HTMLElement | null) {
  if (!root || typeof document === "undefined" || prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "arcade-burst";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 18; i += 1) {
    const bit = document.createElement("span");
    bit.style.setProperty("--dx", `${(Math.random() - 0.5) * 180}px`);
    bit.style.setProperty("--dy", `${-40 - Math.random() * 90}px`);
    bit.style.background = i % 2 === 0 ? "#00ff9d" : "#f59e0b";
    layer.appendChild(bit);
  }
  root.appendChild(layer);
  window.setTimeout(() => layer.remove(), 900);
}
