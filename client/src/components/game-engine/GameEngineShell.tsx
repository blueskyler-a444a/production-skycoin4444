import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { GuestPlayChrome, GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";
import { prefersReducedMotion, readMutePreference, writeMutePreference } from "@/lib/guestPlay";
import { playGameSound, setGameMuted } from "./gameSound";

export function GameEngineShell({
  eyebrow,
  title,
  blurb,
  children,
}: {
  eyebrow: string;
  title: string;
  blurb: string;
  children: (ctx: { token: string | null; chips: number; refresh: () => void }) => ReactNode;
}) {
  const guest = useGuestPlay();
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-4xl space-y-4 px-4 py-6 pb-40">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">{eyebrow}</p>
            <h1 className="mt-1 text-3xl font-black sm:text-4xl">{title}</h1>
            <p className="mt-2 max-w-xl text-sm text-white/55">{blurb} Demo chips have zero cash value. Real-money wagering is disabled.</p>
          </div>
          <Link href="/casino" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Casino lobby</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p role="status" className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/70">Opening your demo game session…</p> : null}
        {guest.start.isError ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/30 bg-amber-300/10 p-3">
            <p className="text-sm text-amber-100">Guest table could not start. Your game is paused until a demo session is ready.</p>
            <button type="button" onClick={guest.retry} disabled={guest.start.isPending} className="rounded-full bg-amber-300 px-4 py-2 text-sm font-bold text-black disabled:opacity-50">
              {guest.start.isPending ? "Retrying…" : "Retry game setup"}
            </button>
          </div>
        ) : null}
        <GuestPlayChrome chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        {children({ token: guest.token, chips: guest.session?.chips ?? 0, refresh: () => guest.refresh() })}
      </div>
    </div>
  );
}

export function BetControls({
  wager,
  onWager,
  disabled,
}: {
  wager: number;
  onWager: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-5 gap-2" data-testid="engine-bet-controls">
      {[1, 5, 10, 25, 50].map((chip) => (
        <button
          key={chip}
          type="button"
          disabled={disabled}
          onClick={() => {
            onWager(chip);
            playGameSound("chip");
          }}
          className={`h-12 rounded-full text-sm font-bold ${wager === chip ? "bg-amber-300 text-black" : "border border-amber-200/30 text-amber-100"}`}
        >
          {chip}
        </button>
      ))}
    </div>
  );
}

export function AutoBetPanel({
  running,
  onStart,
  onStop,
  disabled,
}: {
  running: boolean;
  onStart: (opts: { rounds: number; stopWin: number; stopLoss: number }) => void;
  onStop: () => void;
  disabled?: boolean;
}) {
  const [rounds, setRounds] = useState(10);
  const [stopWin, setStopWin] = useState(50);
  const [stopLoss, setStopLoss] = useState(50);
  return (
    <div className="rounded-2xl border border-white/10 p-3" data-testid="engine-auto-bet">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Auto-bet</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <label className="text-[11px] text-white/50">Rounds
          <input type="number" min={1} max={50} value={rounds} onChange={(event) => setRounds(Number(event.target.value) || 1)} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-black/40 px-2" />
        </label>
        <label className="text-[11px] text-white/50">Stop win
          <input type="number" min={1} max={500} value={stopWin} onChange={(event) => setStopWin(Number(event.target.value) || 50)} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-black/40 px-2" />
        </label>
        <label className="text-[11px] text-white/50">Stop loss
          <input type="number" min={1} max={500} value={stopLoss} onChange={(event) => setStopLoss(Number(event.target.value) || 50)} className="mt-1 h-10 w-full rounded-md border border-white/10 bg-black/40 px-2" />
        </label>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => (running ? onStop() : onStart({ rounds, stopWin, stopLoss }))}
        className="mt-3 h-11 w-full rounded-xl border border-white/10 text-sm"
      >
        {running ? "Stop auto-bet" : "Start auto-bet"}
      </button>
    </div>
  );
}

export function FairnessPanel({ result }: { result: { serverSeed?: string; serverSeedHash?: string; clientSeed?: string; nonce?: number } | null }) {
  if (!result?.serverSeedHash) return null;
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-3 text-xs" data-testid="engine-fairness">
      <p className="font-semibold text-cyan-100">Provably fair</p>
      <p className="mt-1 break-all font-mono text-white/50">Hash {result.serverSeedHash}</p>
      {result.serverSeed ? <p className="mt-1 break-all font-mono text-white/40">Seed {result.serverSeed}</p> : null}
      <p className="mt-1 font-mono text-white/40">Client {result.clientSeed ?? "guest"} · nonce {result.nonce ?? "-"}</p>
      <Link href="/fair" className="mt-2 inline-block text-cyan-200 underline">Verify this round</Link>
    </div>
  );
}

export function HistoryFeed({ rows }: { rows: Array<{ label: string; tone?: string }> }) {
  return (
    <div data-testid="engine-history">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">History</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {rows.length === 0 ? <p className="text-xs text-white/40">No rounds yet.</p> : rows.map((row, index) => (
          <span key={`${row.label}-${index}`} className={`rounded-full px-2 py-1 text-xs ${row.tone ?? "bg-white/10"}`}>{row.label}</span>
        ))}
      </div>
    </div>
  );
}

export function Celebration({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show || prefersReducedMotion()) return <>{children}</>;
  return (
    <motion.div initial={{ scale: 0.96, opacity: 0.7 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
      {children}
    </motion.div>
  );
}

export function SoundToggle() {
  const [muted, setMuted] = useState(readMutePreference);
  return (
    <button
      type="button"
      className="rounded-full border border-white/15 px-3 py-1.5 text-xs"
      onClick={() => {
        const next = !muted;
        setMuted(next);
        writeMutePreference(next);
        setGameMuted(next);
      }}
    >
      {muted ? "Unmute sounds" : "Mute sounds"}
    </button>
  );
}

export { GuestSignInPrompt };
