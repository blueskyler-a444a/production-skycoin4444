import { useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { readMutePreference } from "@/lib/guestPlay";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";
import type { GuestPlayGame } from "@shared/guest-play";
import { GameImpactResult } from "@/components/GameImpactResult";

export function GuestQuickGame({
  game,
  title,
  blurb,
  picks,
}: {
  game: GuestPlayGame;
  title: string;
  blurb: string;
  picks?: Array<{ id: string; label: string }>;
}) {
  const guest = useGuestPlay();
  const play = trpc.guestPlay.play.useMutation();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(5);
  const [pick, setPick] = useState(picks?.[0]?.id ?? "");
  const [cashoutAt, setCashoutAt] = useState(2);
  const [risk, setRisk] = useState("medium");
  const [result, setResult] = useState<any>(null);
  const [prompt, setPrompt] = useState(false);
  const chips = guest.session?.chips ?? 0;

  const run = async () => {
    if (!guest.token) return;
    let next;
    try {
      next = await play.mutateAsync({
        token: guest.token,
        game,
        wager: game === "daily-wheel" ? 0 : wager,
        pick: pick || undefined,
        risk,
        cashoutAt,
        clientSeed: `guest-${game}`,
      });
    } catch (error) {
      const { friendlyGuestPlayError } = await import("@/lib/guestPlayError");
      setResult({ success: false, message: friendlyGuestPlayError(error) });
      return;
    }
    setResult(next);
    if (next.success) {
      playArcadeTone(next.won ? "win" : "lose", !readMutePreference());
      if (next.won) burstConfetti(stageRef.current);
      if (next.promptSignIn) setPrompt(true);
      guest.refresh();
    }
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-3xl space-y-4 px-4 py-6 pb-28">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">GUEST ARCADE</p>
            <h1 className="mt-1 text-3xl font-black">{title}</h1>
            <p className="mt-2 text-sm text-white/55">{blurb} Real-money wagering is disabled. Demo chips have zero cash value.</p>
          </div>
          <Link href="/arcade" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Arcade</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening guest play…</p> : null}
        {guest.start.isError ? <p className="text-sm text-amber-200">Guest play could not start.</p> : null}
        <GuestPlayChrome compact chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        <section ref={stageRef} className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-4 pb-28 sm:p-5" data-testid={`guest-game-${game}`}>
          {game !== "daily-wheel" && (
            <div className="mb-4 grid grid-cols-5 gap-2">
              {[1, 5, 10, 25, 50].map((chip) => (
                <button key={chip} type="button" onClick={() => setWager(chip)} className={`h-11 rounded-full text-sm ${wager === chip ? "bg-amber-300 text-black" : "border border-white/10"}`}>{chip}</button>
              ))}
            </div>
          )}
          {picks && (
            <div className="mb-4 flex flex-wrap gap-2">
              {picks.map((item) => (
                <button key={item.id} type="button" onClick={() => setPick(item.id)} className={`rounded-full px-3 py-2 text-sm ${pick === item.id ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>{item.label}</button>
              ))}
            </div>
          )}
          {(game === "dice" || game === "coinflip") && (
            <div className="mb-5 rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-950/50 to-black/50 p-5 text-center" aria-live="polite">
              <p className="text-xs uppercase tracking-[0.22em] text-cyan-200/70">
                {game === "dice" ? "Percentile dice · 1–100" : "Fair coin · heads or tails"}
              </p>
              {game === "dice" ? (
                <div className="mx-auto mt-3 flex h-28 w-28 items-center justify-center rounded-2xl border-2 border-cyan-200/30 bg-slate-900 text-4xl font-black shadow-lg shadow-cyan-900/30">
                  {play.isPending ? "…" : result?.success ? result.value : "—"}
                </div>
              ) : (
                <div className={`mx-auto mt-3 flex h-28 w-28 items-center justify-center rounded-full border-4 border-amber-200/70 bg-gradient-to-br from-amber-200 to-amber-600 text-2xl font-black text-amber-950 shadow-xl shadow-amber-900/30 ${play.isPending ? "animate-spin" : ""}`}>
                  {play.isPending ? "↻" : result?.success ? (result.side === "heads" ? "H" : "T") : "?"}
                </div>
              )}
              <p className="mt-3 text-xs text-white/55">
                {game === "dice" ? "Pick over or under 50. A roll of exactly 50 is a loss." : "Choose a side before the reveal. Match the result to win."}
              </p>
            </div>
          )}
          {game === "crash" && (
            <label className="mb-4 block text-xs text-white/60">Auto cash-out
              <input type="number" min={1.01} max={100} step={0.01} value={cashoutAt} onChange={(event) => setCashoutAt(Number(event.target.value) || 2)} className="mt-1 h-11 w-28 rounded-md border border-white/10 bg-black/40 px-2" />
            </label>
          )}
          {game === "plinko" && (
            <div className="mb-4 flex gap-2">
              {["low", "medium", "high"].map((item) => (
                <button key={item} type="button" onClick={() => setRisk(item)} className={`rounded-full px-3 py-2 text-sm ${risk === item ? "bg-cyan-400/20" : "border border-white/10"}`}>{item}</button>
              ))}
            </div>
          )}
          <button type="button" data-testid={`play-${game}`} disabled={!guest.token || play.isPending} onClick={() => void run()} className="h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
            {play.isPending ? "Playing…" : result?.success ? "Play again" : "One-tap play"}
          </button>
          {play.isError ? <p className="mt-3 text-sm text-amber-200">That round could not settle. Try again.</p> : null}
          {result && !result.success ? <p className="mt-3 text-sm text-amber-200">{result.message}</p> : null}
          {result?.success ? (
            <div className="mt-4 rounded-2xl border border-white/10 p-4 text-sm">
              <p className="font-semibold">{result.won ? "Win" : "Round settled"} · {result.outcome} · payout {result.payout}</p>
              {result.nearMiss && <p className="mt-1 text-amber-200">{result.nearMiss}</p>}
              {result.crashPoint && <p className="mt-1 text-white/60">Crash point {Number(result.crashPoint).toFixed(2)}x</p>}
              {result.value != null && game === "dice" ? <p className="mt-1 text-white/70">Rolled {result.value} / 100 · selected {pick}</p> : null}
              {result.side && game === "coinflip" ? <p className="mt-1 text-white/70">Landed {result.side} · selected {pick}</p> : null}
              {result.reels && <p className="mt-1 font-mono text-lg">{result.reels.join(" · ")}</p>}
              <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {result.serverSeedHash}</p>
              <Link href="/fair" className="mt-2 inline-block text-cyan-200 underline">Verify this round</Link>
              <GameImpactResult won={Boolean(result.won)} winRef={`${game}:${result.nonce ?? result.outcome}`} />
            </div>
          ) : (
            <p className="mt-3 text-xs text-white/40">Results land instantly. Replay is one tap.</p>
          )}
        </section>
        <GuestPlayChrome chips={chips} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        <GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} />
      </div>
    </div>
  );
}
