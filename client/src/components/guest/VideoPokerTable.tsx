import { useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { prefersReducedMotion, readMutePreference } from "@/lib/guestPlay";
import { VIDEO_POKER_PAYTABLE_ROWS } from "@shared/guest-video-poker";
import { GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { friendlyGuestPlayError } from "@/lib/guestPlayError";

type CardView = { rank: string; suit: string; id: string };

function PokerCard({ card, held, delay, onToggle, canHold }: { card?: CardView; held?: boolean; delay: number; onToggle?: () => void; canHold?: boolean }) {
  const red = card?.suit === "♥" || card?.suit === "♦";
  return (
    <button
      type="button"
      disabled={!canHold}
      onClick={onToggle}
      className={`bj-card vp-card ${prefersReducedMotion() ? "bj-card-still" : ""} ${held ? "vp-held" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {card ? (
        <>
          <span className={red ? "text-rose-500" : "text-slate-900"}>{card.rank}</span>
          <span className={red ? "text-rose-500" : "text-slate-900"}>{card.suit}</span>
          <span className="mt-1 text-[10px] uppercase tracking-wide text-slate-500">{held ? "Held" : canHold ? "Hold" : ""}</span>
        </>
      ) : (
        <span className="text-slate-400">🂠</span>
      )}
    </button>
  );
}

export function VideoPokerTable({ token, chips, onSettled }: { token: string | null; chips: number; onSettled?: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(5);
  const [held, setHeld] = useState([false, false, false, false, false]);
  const [last, setLast] = useState<any>(null);
  const [prompt, setPrompt] = useState(false);
  const deal = trpc.guestPlay.dealVideoPoker.useMutation();
  const draw = trpc.guestPlay.drawVideoPoker.useMutation();
  const collect = trpc.guestPlay.collectVideoPoker.useMutation();
  const doubleUp = trpc.guestPlay.doubleVideoPoker.useMutation();
  const table = last?.table;
  const soundOn = !readMutePreference();

  const apply = (result: any) => {
    setLast(result);
    if (!result?.success) return;
    if (result.table?.phase === "hold") setHeld([false, false, false, false, false]);
    if (result.table?.phase === "settled") {
      playArcadeTone(result.won ? "win" : "lose", soundOn);
      if (result.won) burstConfetti(stageRef.current);
      if (result.promptSignIn) setPrompt(true);
      onSettled?.();
    } else {
      playArcadeTone("click", soundOn);
    }
  };

  return (
    <section ref={stageRef} className="relative overflow-hidden rounded-[28px] border border-sky-300/20 bg-[#071018] p-3 sm:p-5" data-testid="video-poker-table">
      <div className="vp-felt rounded-[24px] px-3 py-5 sm:px-6">
        <p className="text-center font-mono text-[10px] tracking-[0.28em] text-sky-100/70">JACKS OR BETTER · 9/6 PAYTABLE</p>
        <div className="mt-4 grid grid-cols-5 gap-1 sm:gap-2">
          {VIDEO_POKER_PAYTABLE_ROWS.map((row) => (
            <div key={row.rank} className={`rounded-lg px-1 py-1 text-center text-[10px] sm:text-xs ${table?.rank === row.rank ? "bg-amber-300 text-black" : "bg-black/30 text-sky-50"}`}>
              <p className="font-semibold leading-tight">{row.label}</p>
              <p>{row.pays}x</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex min-h-[110px] justify-center gap-1 sm:gap-2">
          {(table?.cards ?? [null, null, null, null, null]).map((card: CardView | null, index: number) => (
            <PokerCard
              key={card?.id ?? `empty-${index}`}
              card={card ?? undefined}
              held={held[index]}
              delay={index * 80}
              canHold={table?.phase === "hold"}
              onToggle={() => setHeld((current) => current.map((flag, i) => (i === index ? !flag : flag)))}
            />
          ))}
        </div>
        {table?.label && table.phase !== "hold" ? <p className="mt-3 text-center text-sm text-amber-100">{table.label} · {table.payout} demo chips</p> : <p className="mt-3 text-center text-sm text-white/45">Deal five cards, tap to hold, then draw.</p>}
        {table?.doubleCard ? <p className="mt-2 text-center text-sm">Double card {table.doubleCard.rank}{table.doubleCard.suit}</p> : null}
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {[1, 5, 10, 25, 50].map((chip) => (
          <button key={chip} type="button" onClick={() => setWager(chip)} className={`h-12 rounded-full text-sm font-bold ${wager === chip ? "bg-amber-300 text-black" : "border border-amber-200/30 text-amber-100"}`}>{chip}</button>
        ))}
      </div>

      <div className="sticky bottom-20 z-10 mt-4 grid grid-cols-2 gap-2 sm:static sm:grid-cols-4">
        <button type="button" data-testid="vp-deal" disabled={!token || deal.isPending || table?.phase === "hold" || table?.phase === "double"} onClick={() => token && void deal.mutateAsync({ token, wager, clientSeed: "guest-video-poker" }).then(apply).catch((error) => setLast({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
          {table?.phase === "settled" ? "Deal again" : "Deal"}
        </button>
        <button type="button" data-testid="vp-draw" disabled={table?.phase !== "hold" || draw.isPending} onClick={() => token && void draw.mutateAsync({ token, held }).then(apply).catch((error) => setLast({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40">Draw</button>
        <button type="button" data-testid="vp-collect" disabled={!table?.canCollect || collect.isPending} onClick={() => token && void collect.mutateAsync({ token }).then(apply).catch((error) => setLast({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40">Collect</button>
        <button type="button" data-testid="vp-double-red" disabled={!table?.canDouble || doubleUp.isPending} onClick={() => token && void doubleUp.mutateAsync({ token, guess: "red" }).then(apply).catch((error) => setLast({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-rose-500/80 font-semibold disabled:opacity-40">Double red</button>
        <button type="button" data-testid="vp-double-black" disabled={!table?.canDouble || doubleUp.isPending} onClick={() => token && void doubleUp.mutateAsync({ token, guess: "black" }).then(apply).catch((error) => setLast({ success: false, message: friendlyGuestPlayError(error) }))} className="col-span-2 h-12 rounded-xl bg-slate-800 font-semibold disabled:opacity-40 sm:col-span-4">Double black</button>
      </div>

      {last && !last.success ? <p className="mt-3 text-sm text-amber-200">{last.message}</p> : null}
      {table?.phase === "settled" && last?.serverSeedHash ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm" data-testid="vp-result">
          <p className="font-semibold">{last.won ? "Win" : "Hand settled"} · payout {last.payout} demo chips</p>
          <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {last.serverSeedHash}</p>
          <Link href={`/fair?hash=${last.serverSeedHash ?? ""}`} className="mt-2 inline-block text-cyan-200 underline">Verify this deal</Link>
        </div>
      ) : null}
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips · no cash-out</p>
      <div className="mt-3"><GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} /></div>
    </section>
  );
}
