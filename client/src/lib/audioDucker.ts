/**
 * Central audio-ducking controller.
 * Smoothly ramps background music / media down while speech recognition is
 * active, then restores when listening pauses. Never abruptly cuts buffers.
 */

export const AUDIO_DUCK_RAMP_MS = 180;

export type DuckableMedia = {
  volume: number;
  paused: boolean;
  pause: () => void;
  play?: () => Promise<void> | void;
};

export type GainLike = {
  gain: {
    value: number;
    cancelScheduledValues?: (when: number) => void;
    setValueAtTime?: (value: number, when: number) => void;
    linearRampToValueAtTime: (value: number, endTime: number) => void;
  };
};

export type AudioContextLike = {
  currentTime: number;
  destination: unknown;
  createGain: () => GainLike;
  resume?: () => Promise<void>;
  close?: () => Promise<void>;
};

export type AudioDuckerDeps = {
  rampMs?: number;
  now?: () => number;
  getMedia?: () => DuckableMedia[];
  createContext?: () => AudioContextLike | null;
  schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancel?: (id: ReturnType<typeof setTimeout>) => void;
  fadeSteps?: number;
};

type MediaSnapshot = {
  media: DuckableMedia;
  volume: number;
  wasPaused: boolean;
};

function defaultGetMedia(): DuckableMedia[] {
  if (typeof document === "undefined") return [];
  return Array.from(document.querySelectorAll("audio, video")) as unknown as DuckableMedia[];
}

function defaultCreateContext(): AudioContextLike | null {
  if (typeof window === "undefined") return null;
  const Ctor = (window as unknown as { AudioContext?: new () => AudioContext; webkitAudioContext?: new () => AudioContext }).AudioContext
    || (window as unknown as { webkitAudioContext?: new () => AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor() as unknown as AudioContextLike;
  } catch {
    return null;
  }
}

export class AudioDucker {
  readonly rampMs: number;
  private readonly now: () => number;
  private readonly getMedia: () => DuckableMedia[];
  private readonly createContext: () => AudioContextLike | null;
  private readonly schedule: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  private readonly cancel: (id: ReturnType<typeof setTimeout>) => void;
  private readonly fadeSteps: number;
  private ducked = false;
  private snapshots: MediaSnapshot[] = [];
  private fadeTimers: Array<ReturnType<typeof setTimeout>> = [];
  private context: AudioContextLike | null = null;
  private gain: GainLike | null = null;
  duckedGainTarget = 1;

  constructor(deps: AudioDuckerDeps = {}) {
    this.rampMs = deps.rampMs ?? AUDIO_DUCK_RAMP_MS;
    this.now = deps.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
    this.getMedia = deps.getMedia ?? defaultGetMedia;
    this.createContext = deps.createContext ?? defaultCreateContext;
    this.schedule = deps.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.cancel = deps.cancel ?? ((id) => clearTimeout(id));
    this.fadeSteps = deps.fadeSteps ?? 6;
  }

  isDucked(): boolean {
    return this.ducked;
  }

  getGainNode(): GainLike | null {
    return this.gain;
  }

  async duck(): Promise<void> {
    if (this.ducked) return;
    this.ducked = true;
    this.clearFades();
    this.ensureGain();
    this.rampGain(0);
    this.snapshots = this.getMedia().map((media) => ({
      media,
      volume: media.volume,
      wasPaused: media.paused,
    }));
    await this.fadeMedia(0);
    for (const snap of this.snapshots) {
      if (!snap.wasPaused) {
        try { snap.media.pause(); } catch { /* media may already be gone */ }
      }
    }
  }

  async unduck(): Promise<void> {
    if (!this.ducked) return;
    this.ducked = false;
    this.clearFades();
    this.rampGain(1);
    for (const snap of this.snapshots) {
      snap.media.volume = 0;
      if (!snap.wasPaused && snap.media.play) {
        try { void snap.media.play(); } catch { /* autoplay may be blocked */ }
      }
    }
    await this.fadeMediaRestore();
    this.snapshots = [];
  }

  dispose(): void {
    this.clearFades();
    this.snapshots = [];
    this.ducked = false;
    this.gain = null;
    if (this.context?.close) void this.context.close();
    this.context = null;
  }

  private ensureGain() {
    if (this.gain) return;
    this.context = this.createContext();
    if (!this.context) return;
    this.gain = this.context.createGain();
    this.gain.gain.value = 1;
  }

  private rampGain(target: number) {
    this.duckedGainTarget = target;
    if (!this.gain || !this.context) return;
    const when = this.context.currentTime;
    const end = when + this.rampMs / 1000;
    try {
      this.gain.gain.cancelScheduledValues?.(when);
      this.gain.gain.setValueAtTime?.(this.gain.gain.value, when);
      this.gain.gain.linearRampToValueAtTime(target, end);
    } catch {
      this.gain.gain.value = target;
    }
  }

  private fadeMedia(target: number): Promise<void> {
    return this.animateVolumes(() => target);
  }

  private fadeMediaRestore(): Promise<void> {
    return this.animateVolumes((snap) => snap.volume);
  }

  private animateVolumes(resolveTarget: (snap: MediaSnapshot) => number): Promise<void> {
    const snaps = this.snapshots;
    if (snaps.length === 0) return Promise.resolve();
    const steps = Math.max(1, this.fadeSteps);
    const stepMs = this.rampMs / steps;
    return new Promise((resolve) => {
      let step = 0;
      const tick = () => {
        step += 1;
        const t = Math.min(1, step / steps);
        for (const snap of snaps) {
          const target = resolveTarget(snap);
          const from = snap.media.volume;
          snap.media.volume = from + (target - from) * (1 / (steps - step + 1));
          if (step >= steps) snap.media.volume = target;
        }
        if (step >= steps) {
          resolve();
          return;
        }
        this.fadeTimers.push(this.schedule(tick, stepMs));
      };
      this.fadeTimers.push(this.schedule(tick, stepMs));
    });
  }

  private clearFades() {
    for (const id of this.fadeTimers) this.cancel(id);
    this.fadeTimers = [];
  }
}

let sharedDucker: AudioDucker | null = null;

export function getSharedAudioDucker(): AudioDucker {
  if (!sharedDucker) sharedDucker = new AudioDucker();
  return sharedDucker;
}

export function resetSharedAudioDucker() {
  sharedDucker?.dispose();
  sharedDucker = null;
}
