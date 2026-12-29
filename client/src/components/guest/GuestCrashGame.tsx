import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { readMutePreference } from "@/lib/guestPlay";
import { crashMultiplierAt } from "@shared/sprint81-fair";
import { GuestPlayChrome, GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";

type CrashResult = {
  crashed: boolean;
  crashPoint: number;
  cashoutAt: number;
  payout: number;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  nearMiss?: string | null;
};

function drawCrash(canvas: HTMLCanvasElement, multiplier: number, crashed: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#071018";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const y = (height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  const points = 48;
  ctx.strokeStyle = crashed ? "#fb7185" : "#34d399";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= points; i += 1) {
    const m = 1 + ((multiplier - 1) * i) / points;
    const x = (i / points) * (width - 16) + 8;
    const y = height - 12 - Math.min(height - 28, (m - 1) * 36);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = crashed ? "#fecdd3" : "#fde68a";
  ctx.font = "bold 28px monospace";
  ctx.fillText(`${multiplier.toFixed(2)}x`, 16, 36);
}

export function GuestCrashGame({ embedded = false, skinTitle }: { embedded?: boolean; skinTitle?: string }) {
  const guest = useGuestPlay();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wager, setWager] = useState(5);
  const [autoCashout, setAutoCashout] = useState("2.00");
  const [live, setLive] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [multiplier, setMultiplier] = useState(1);
  const [result, setResult] = useState<CrashResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(false);
  const start = trpc.guestPlay.startCrash.useMutation();
  const cashOut = trpc.guestPlay.cashOutCrash.useMutation();
  const crashState = trpc.guestPlay.crashState.useQuery(
    { token: guest.token ?? "pending-guest-play-token-xx" },
    { enabled: Boolean(guest.token), refetchInterval: live ? 200 : false },
  );
  const history = trpc.guestPlay.history.useQuery(
    { token: guest.token ?? "pending-guest-play-token-xx" },
    { enabled: Boolean(guest.token) },
  );
  const chips = guest.session?.chips ?? 0;
  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!live || !startedAt || result) return;
    const tick = () => setMultiplier(crashMultiplierAt(Date.now() - startedAt));
    tick();
    const id = window.setInterval(tick, reduceMotion ? 200 : 40);
    return () => window.clearInterval(id);
  }, [live, startedAt, result, reduceMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCrash(canvas, result?.crashed ? result.crashPoint : multiplier, Boolean(result?.crashed));
  }, [multiplier, result]);

  useEffect(() => {
    const data = crashState.data;
    if (!data || !("status" in data)) return;
    if (data.status === "live") {
      setLive(true);
      setStartedAt(data.startedAt);
      setMultiplier(data.multiplier);
      return;
    }
    if ((data.status === "crashed" || data.status === "cashed") && "crashPoint" in data) {
      setLive(false);
      setStartedAt(null);
      setResult({
        crashed: data.crashed,
        crashPoint: data.crashPoint,
        cashoutAt: data.cashoutAt,
        payout: data.payout,
        serverSeed: data.serverSeed,
        serverSeedHash: data.serverSeedHash,
        clientSeed: data.clientSeed,
        nonce: data.nonce,
        nearMiss: data.nearMiss,
      });
      setMultiplier(data.crashed ? data.crashPoint : data.cashoutAt);
      playArcadeTone(data.crashed ? "lose" : "win", !readMutePreference());
      if (!data.crashed) burstConfetti(canvasRef.current);
      if (data.promptSignIn) setPrompt(true);
      guest.refresh();
      void history.refetch();
    }
  }, [crashState.data]);

  const launch = async () => {
    if (!guest.token) return;
    setError(null);
    setResult(null);
    let created;
    try {
      created = await start.mutateAsync({
        token: guest.token,
        wager,
        autoCashout: Number(autoCashout) || undefined,
        clientSeed: "guest-crash",
      });
    } catch (error) {
      const { friendlyGuestPlayError } = await import("@/lib/guestPlayError");
      setError(friendlyGuestPlayError(error, "SkyCrash could not start. Try again."));
      return;
    }
    if (!created.success) {
      setError(created.message);
      return;
    }
    setLive(true);
    setStartedAt(created.startedAt);
    setMultiplier(1);
    guest.refresh();
  };

  const cash = async () => {
    if (!guest.token || !live) return;
    let settled;
    try {
      settled = await cashOut.mutateAsync({ token: guest.token });
    } catch (error) {
      const { friendlyGuestPlayError } = await import("@/lib/guestPlayError");
      setError(friendlyGuestPlayError(error, "Cash-out could not settle. Try again."));
      return;
    }
    if (!settled.success) {
      setError(settled.message);
      return;
    }
    setLive(false);
    setStartedAt(null);
    setResult({
      crashed: settled.crashed,
      crashPoint: settled.crashPoint,
      cashoutAt: settled.cashoutAt,
      payout: settled.payout,
      serverSeed: settled.serverSeed,
      serverSeedHash: settled.serverSeedHash,
      clientSeed: settled.clientSeed,
      nonce: settled.nonce,
      nearMiss: settled.nearMiss,
    });
    setMultiplier(settled.crashed ? settled.crashPoint : settled.cashoutAt);
    playArcadeTone(settled.crashed ? "lose" : "win", !readMutePreference());
    if (!settled.crashed) burstConfetti(canvasRef.current);
    if (settled.promptSignIn) setPrompt(true);
    guest.refresh();
    void history.refetch();
  };

  const crashHistory = (history.data ?? []).filter((round) => round.game === "crash").slice(0, 8);

  const stage = (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-4 pb-28 sm:p-5" data-testid="guest-game-crash">
      <div className="mb-4 grid grid-cols-5 gap-2">
        {[1, 5, 10, 25, 50].map((chip) => (
          <button key={chip} type="button" disabled={live} onClick={() => setWager(chip)} className={`h-11 rounded-full text-sm ${wager === chip ? "bg-amber-300 text-black" : "border border-white/10"}`}>{chip}</button>
        ))}
      </div>
      <canvas ref={canvasRef} width={640} height={220} className="mb-4 h-48 w-full rounded-2xl border border-white/10 bg-black/50" data-testid="skycrash-canvas" />
      <label className="mb-3 block text-xs text-white/60">Auto cash-out
        <input type="number" min={1.01} max={100} step={0.01} value={autoCashout} disabled={live} onChange={(event) => setAutoCashout(event.target.value)} className="mt-1 h-11 w-28 rounded-md border border-white/10 bg-black/40 px-2" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" data-testid="crash-launch" disabled={!guest.token || live || start.isPending} onClick={() => void launch()} className="h-12 rounded-xl bg-emerald-400 font-black text-black disabled:opacity-40">
          {start.isPending ? "Launching…" : "Launch"}
        </button>
        <button type="button" data-testid="crash-cashout" disabled={!live || cashOut.isPending} onClick={() => void cash()} className="h-12 rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
          Cash Out
        </button>
      </div>
      {error ? <p className="mt-3 text-sm text-amber-200">{error}</p> : null}
      {guest.start.isError ? <p className="mt-3 text-sm text-amber-200">Guest play could not start.</p> : null}
      {result ? (
        <div className="mt-4 rounded-2xl border border-white/10 p-4 text-sm" data-testid="crash-result">
          <p className="font-semibold">{result.crashed ? `Crashed at ${result.crashPoint.toFixed(2)}x` : `Cashed out at ${result.cashoutAt.toFixed(2)}x · payout ${result.payout}`}</p>
          <p className="mt-1 text-white/60">Crash point {result.crashPoint.toFixed(2)}x</p>
          {result.nearMiss ? <p className="mt-1 text-amber-200">{result.nearMiss}</p> : null}
          <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {result.serverSeedHash}</p>
          <p className="break-all font-mono text-[11px] text-white/45">Seed {result.serverSeed}</p>
          <Link href={`/fair?serverSeed=${encodeURIComponent(result.serverSeed)}&serverSeedHash=${encodeURIComponent(result.serverSeedHash)}&clientSeed=${encodeURIComponent(result.clientSeed)}&nonce=${result.nonce}`} className="mt-2 inline-block text-cyan-200 underline">Verify this round</Link>
        </div>
      ) : (
        <p className="mt-3 text-xs text-white/40">The multiplier climbs until you cash out or the rocket crashes. Demo chips have zero cash value.</p>
      )}
      <div className="mt-4" data-testid="crash-history">
        <p className="text-xs uppercase tracking-wider text-white/40">Recent crash points</p>
        {history.isLoading ? <p className="mt-2 text-xs text-white/40">Loading history…</p> : null}
        {crashHistory.length === 0 && !history.isLoading ? <p className="mt-2 text-xs text-white/40">No SkyCrash rounds yet.</p> : null}
        <div className="mt-2 flex flex-wrap gap-2">
          {crashHistory.map((round) => (
            <span key={round.id} className={`rounded-full px-2 py-1 font-mono text-xs ${round.won ? "bg-emerald-400/15 text-emerald-100" : "bg-rose-400/15 text-rose-100"}`}>
              {round.outcome.replace("crash:", "").replace(":bust", "x")}
            </span>
          ))}
        </div>
      </div>
    </section>
  );

  if (embedded) return stage;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-3xl space-y-4 px-4 py-6 pb-28">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">GUEST ARCADE</p>
            <h1 className="mt-1 text-3xl font-black">{skinTitle ?? "SkyCrash"}</h1>
            <p className="mt-2 text-sm text-white/55">Ride the rising multiplier and cash out before it crashes. Real-money wagering is disabled. Demo chips have zero cash value.</p>
          </div>
          <Link href="/arcade" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Arcade</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening guest play…</p> : null}
        <GuestPlayChrome compact chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        {stage}
        <GuestPlayChrome chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        <GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} />
      </div>
    </div>
  );
}
