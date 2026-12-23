import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import {
  LITTY_FLAIRS,
  LITTY_HOUSE_RULE,
  LITTY_PROMPT_CHIPS,
  readLittyAgeGate,
  readLittyVisitorKey,
  writeLittyAgeGate,
  writeLittyVisitorKey,
  type LittyFlair,
} from "@shared/imageboards";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

function browserStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sessionStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function useLittyAgeGate() {
  const [verified, setVerified] = useState(() =>
    typeof window !== "undefined" && (readLittyAgeGate(browserStore()) || readLittyAgeGate(sessionStore())),
  );
  useEffect(() => {
    setVerified(readLittyAgeGate(browserStore()) || readLittyAgeGate(sessionStore()));
  }, []);
  const enter = () => {
    writeLittyAgeGate(browserStore());
    writeLittyAgeGate(sessionStore());
    setVerified(true);
  };
  return { verified, enter };
}

function ensureVisitorKey() {
  const existing = readLittyVisitorKey(browserStore()) || readLittyVisitorKey(sessionStore());
  if (existing) return existing;
  const next = `litty_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`.slice(0, 64);
  writeLittyVisitorKey(browserStore(), next);
  writeLittyVisitorKey(sessionStore(), next);
  return next;
}

export function LittyAgeGate({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="litty-lounge-panel space-y-4 p-5" data-testid="litty-age-gate">
      <p className="font-mono text-[11px] tracking-[0.28em] text-[#c4b5fd]">21+ LITTY LOUNGE</p>
      <h2 className="font-mono text-2xl font-bold text-[#e9d5ff]">Smokers Lounge</h2>
      <p className="max-w-2xl text-sm text-zinc-300">{LITTY_HOUSE_RULE}</p>
      <Button type="button" className="litty-enter-btn" data-testid="litty-enter" onClick={onEnter}>
        I&apos;m 21+ — Enter the Litty Lounge
      </Button>
      <p className="font-mono text-[11px] text-zinc-500">
        Reports land on the public <Link href="/modlog" className="text-[#00ff9d] underline">/modlog</Link>.
      </p>
    </section>
  );
}

function useLofiPad() {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<AudioNode[]>([]);
  const [playing, setPlaying] = useState(false);

  const stop = () => {
    for (const node of nodesRef.current) {
      try {
        if ("stop" in node && typeof (node as OscillatorNode).stop === "function") {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Oscillators can already be stopped when the toggle flips quickly.
      }
    }
    nodesRef.current = [];
    setPlaying(false);
  };

  const start = async () => {
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = ctxRef.current ?? new AudioCtx();
    ctxRef.current = ctx;
    if (ctx.state === "suspended") await ctx.resume();
    stop();
    const master = ctx.createGain();
    master.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 720;
    master.connect(filter);
    filter.connect(ctx.destination);

    const freqs = [110, 164.81, 196, 246.94];
    const oscillators = freqs.map((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = index % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      gain.gain.value = 0.18;
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      return osc;
    });
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    nodesRef.current = [...oscillators, lfo, master, filter, lfoGain];
    setPlaying(true);
  };

  useEffect(() => () => stop(), []);

  return {
    playing,
    toggle: async () => {
      if (playing) stop();
      else await start();
    },
  };
}

export function LittyLoungeHeader({
  flair,
  onFlair,
}: {
  flair: LittyFlair | "All";
  onFlair: (next: LittyFlair | "All") => void;
}) {
  const [visitorKey, setVisitorKey] = useState<string | null>(null);
  const audio = useLofiPad();
  useEffect(() => {
    setVisitorKey(ensureVisitorKey());
  }, []);
  const rotation = trpc.boards.littyRotation.useQuery(
    { visitorKey: visitorKey ?? undefined },
    { enabled: Boolean(visitorKey), refetchInterval: 20_000 },
  );
  const toggle = trpc.boards.toggleLittyRotation.useMutation({
    onSuccess: () => rotation.refetch(),
  });
  const heartbeat = trpc.boards.heartbeatLittyRotation.useMutation();

  useEffect(() => {
    if (!visitorKey) return;
    heartbeat.mutate({ visitorKey });
  }, [visitorKey]);

  const joined = Boolean(rotation.data?.joined);
  const count = rotation.data?.count ?? 0;

  return (
    <section className="litty-lounge-panel space-y-4 p-4" data-testid="litty-lounge">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.28em] text-[#c4b5fd]">21+ SMOKERS LOUNGE</p>
          <h2 className="mt-1 font-mono text-2xl font-bold text-[#e9d5ff]">Litty Group hangout</h2>
          <p className="mt-2 max-w-2xl text-sm text-zinc-300">{LITTY_HOUSE_RULE}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="litty-rotation"
            className={`litty-rotation-btn ${joined ? "is-live" : ""}`}
            onClick={() => visitorKey && toggle.mutate({ visitorKey })}
          >
            {joined ? "Pass the Vibe" : "Join the Rotation 🔥"}
            <span className="ml-2 font-mono text-[11px] text-[#00ff9d]">{count} in the lounge</span>
          </button>
          <button
            type="button"
            data-testid="litty-audio-toggle"
            className="border border-[#c4b5fd]/40 px-3 py-2 font-mono text-xs text-[#e9d5ff]"
            onClick={() => void audio.toggle()}
          >
            {audio.playing ? "Mute lo-fi pad" : "Play lo-fi pad"}
          </button>
        </div>
      </div>
      <p className="font-mono text-[11px] text-zinc-500">
        Ambient pad is synthesized in the browser and starts muted. Thread and reply reports go to{" "}
        <Link href="/modlog" className="text-[#00ff9d] underline">/modlog</Link>.
        {" "}Watch-together jukebox rooms live at{" "}
        <Link href="/hangouts" className="text-[#00ff9d] underline" data-testid="litty-jukebox-link">/hangouts</Link>.
      </p>
      <div className="flex flex-wrap gap-2" data-testid="litty-flair-filters">
        {(["All", ...LITTY_FLAIRS] as const).map(option => (
          <button
            key={option}
            type="button"
            data-testid={`litty-flair-${option.replace(/\s+/g, "-").toLowerCase()}`}
            onClick={() => onFlair(option)}
            className={`rounded-full border px-2 py-1 font-mono text-[11px] ${
              flair === option ? "border-[#00ff9d] text-[#00ff9d]" : "border-white/10 text-zinc-400"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}

export function LittyPromptBar({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" data-testid="litty-prompt-bar">
      {LITTY_PROMPT_CHIPS.map(prompt => (
        <button
          key={prompt}
          type="button"
          data-testid="litty-prompt-chip"
          className="rounded-full border border-[#c4b5fd]/30 px-2 py-1 font-mono text-[11px] text-[#e9d5ff] hover:border-[#00ff9d]/50"
          onClick={() => onPick(prompt)}
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}

export function LittyFlairPicker({
  value,
  onChange,
}: {
  value: LittyFlair | "";
  onChange: (next: LittyFlair | "") => void;
}) {
  return (
    <label className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400">
      Mood flair
      <select
        data-testid="litty-flair-picker"
        className="border border-white/10 bg-black/40 px-2 py-1 text-xs text-zinc-100"
        value={value}
        onChange={event => onChange((event.target.value || "") as LittyFlair | "")}
      >
        <option value="">No flair</option>
        {LITTY_FLAIRS.map(flair => (
          <option key={flair} value={flair}>{flair}</option>
        ))}
      </select>
    </label>
  );
}
