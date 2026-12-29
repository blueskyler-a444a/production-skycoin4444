import { useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { prefersReducedMotion, readMutePreference } from "@/lib/guestPlay";
import { GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { friendlyGuestPlayError } from "@/lib/guestPlayError";

type CardView = { rank: string; suit: string; id: string };

function PlayingCard({ card, hidden, delay }: { card?: CardView; hidden?: boolean; delay: number }) {
  const red = card?.suit === "♥" || card?.suit === "♦";
  return (
    <div
      className={`bj-card ${hidden ? "bj-card-back" : "bj-card-face"} ${prefersReducedMotion() ? "bj-card-still" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {hidden || !card ? (
        <span className="text-lg">🂠</span>
      ) : (
        <>
          <span className={red ? "text-rose-500" : "text-slate-900"}>{card.rank}</span>
          <span className={red ? "text-rose-500" : "text-slate-900"}>{card.suit}</span>
        </>
      )}
    </div>
  );
}

export function BlackjackTable({ token, chips, onSettled }: { token: string | null; chips: number; onSettled?: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(10);
  const [prompt, setPrompt] = useState(false);
  const [last, setLast] = useState<any>(null);
  const deal = trpc.guestPlay.dealBlackjack.useMutation();
  const act = trpc.guestPlay.actBlackjack.useMutation();
  const table = last?.table;
  const soundOn = !readMutePreference();
  const chipStack = useMemo(() => Math.max(1, Math.min(8, Math.round(wager / 5))), [wager]);

  const applyResult = (result: any) => {
    setLast(result);
    if (!result?.success) return;
    const settled = result.table?.phase === "settled";
    if (settled) {
      const outcome = result.settlements?.[0]?.outcome;
      playArcadeTone(outcome === "lose" || outcome === "bust" ? "lose" : "win", soundOn);
      if (outcome === "win" || outcome === "blackjack" || outcome === "push") burstConfetti(stageRef.current);
      if (result.promptSignIn) setPrompt(true);
      onSettled?.();
    } else {
      playArcadeTone("click", soundOn);
    }
  };

  const dealHand = async () => {
    if (!token) return;
    try {
      const result = await deal.mutateAsync({ token, wager, clientSeed: "guest-blackjack" });
      applyResult(result);
    } catch (error) {
      setLast({ success: false, message: friendlyGuestPlayError(error) });
    }
  };

  const actHand = async (action: "hit" | "stand" | "double" | "split") => {
    if (!token) return;
    try {
      const result = await act.mutateAsync({ token, action });
      applyResult(result);
    } catch (error) {
      setLast({ success: false, message: friendlyGuestPlayError(error) });
    }
  };

  const playerTurn = table?.phase === "player";
  const settled = table?.phase === "settled";

  return (
    <section ref={stageRef} className="relative overflow-hidden rounded-[28px] border border-emerald-300/20 bg-[#07150f] p-3 pb-6 sm:p-5" data-testid="blackjack-table">
      <div className="bj-felt relative overflow-hidden rounded-[24px] px-3 py-3 sm:px-6 sm:py-8">
        <div className="pointer-events-none absolute inset-6 rounded-[40%] border border-emerald-200/15" />
        <p className="text-center font-mono text-[10px] tracking-[0.28em] text-emerald-100/70">PAYS 3:2 · DEALER STANDS ON 17</p>

        <div className="mt-3 text-center sm:mt-5">
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-100/60">Dealer {table ? `· ${table.dealerTotal}` : ""}</p>
          <div className="mt-2 flex min-h-[62px] justify-center gap-2 sm:mt-3 sm:min-h-[92px]">
            {(table?.dealer ?? []).map((card: CardView, index: number) => (
              <PlayingCard key={`${card.id}-${index}`} card={card} delay={index * 90} />
            ))}
            {table?.dealerHoleHidden && <PlayingCard hidden delay={120} />}
            {!table && <p className="self-center text-sm text-emerald-50/50">Place chips and deal.</p>}
          </div>
        </div>

        <div className="my-3 flex items-center justify-center gap-1 sm:my-6">
          {Array.from({ length: chipStack }).map((_, index) => (
            <span key={index} className="bj-chip" style={{ transform: `translateY(${-index * 3}px)` }}>{index === chipStack - 1 ? wager : ""}</span>
          ))}
        </div>

        <div className="text-center">
          <div className="flex min-h-[62px] flex-wrap justify-center gap-4 sm:min-h-[92px]">
            {(table?.hands ?? []).map((hand: any, handIndex: number) => (
              <div key={handIndex} className={`rounded-2xl px-2 py-1 ${table.activeHand === handIndex && playerTurn ? "ring-2 ring-amber-300/70" : ""}`}>
                <div className="flex justify-center gap-2">
                  {hand.cards.map((card: CardView, index: number) => (
                    <PlayingCard key={`${card.id}-${index}`} card={card} delay={index * 90} />
                  ))}
                </div>
                <p className="mt-2 font-mono text-sm text-white">Player {hand.total}{hand.soft ? " soft" : ""}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-5 gap-2">
        {[5, 10, 15, 25, 50].map((chip) => (
          <button key={chip} type="button" onClick={() => setWager(chip)} className={`h-12 rounded-full text-sm font-bold ${wager === chip ? "bg-amber-300 text-black" : "border border-amber-200/30 text-amber-100"}`}>
            {chip}
          </button>
        ))}
      </div>

      <div className="relative z-0 mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="bj-controls">
        <button type="button" data-testid="bj-deal" disabled={!token || deal.isPending || playerTurn} onClick={() => void dealHand()} className="h-12 rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
          {settled ? "Deal again" : "Deal"}
        </button>
        <button type="button" data-testid="bj-hit" disabled={!playerTurn || act.isPending} onClick={() => void actHand("hit")} className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40">Hit</button>
        <button type="button" data-testid="bj-stand" disabled={!playerTurn || act.isPending} onClick={() => void actHand("stand")} className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40">Stand</button>
        <button type="button" data-testid="bj-double" disabled={!table?.canDouble || act.isPending} onClick={() => void actHand("double")} className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40">Double</button>
        <button type="button" data-testid="bj-split" disabled={!table?.canSplit || act.isPending} onClick={() => void actHand("split")} className="col-span-2 h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40 sm:col-span-4">Split</button>
      </div>

      {deal.isError || act.isError ? <p className="mt-3 text-sm text-amber-200">The table could not settle that action. Try Deal again.</p> : null}
      {last && !last.success && <p className="mt-3 text-sm text-amber-200">{last.message}</p>}
      {settled && last?.settlements && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm" data-testid="bj-result">
          <p className="font-semibold text-white">{last.settlements.map((item: any) => item.outcome).join(" · ")} · payout {last.payout} demo chips</p>
          {last.nearMiss && <p className="mt-1 text-amber-200">{last.nearMiss}</p>}
          <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {last.serverSeedHash}</p>
          <Link href={`/fair?hash=${last.serverSeedHash ?? ""}`} className="mt-2 inline-block text-cyan-200 underline">Verify this shoe</Link>
        </div>
      )}
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips · no cash-out</p>
      <div className="mt-3">
        <GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} />
      </div>
    </section>
  );
}
