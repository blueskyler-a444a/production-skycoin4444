import { useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { burstConfetti } from "@/lib/arcadeFx";
import { prefersReducedMotion } from "@/lib/guestPlay";
import { ROULETTE_BOARD_ROWS, rouletteColor, rouletteHotCold, type RouletteBet, type RouletteBetType } from "@shared/guest-roulette";
import { BetControls, Celebration, FairnessPanel, GuestSignInPrompt, HistoryFeed } from "@/components/game-engine/GameEngineShell";
import { PixiRouletteWheel } from "@/components/game-engine/PixiRouletteWheel";
import { playGameSound } from "@/components/game-engine/gameSound";
import { friendlyGuestPlayError } from "@/lib/guestPlayError";

const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function RouletteTable({ token, chips, onSettled }: { token: string | null; chips: number; onSettled?: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const casino = trpc.guestPlay.casinoState.useQuery({ token: token ?? "pending-guest-play-token-xx" }, { enabled: Boolean(token) });
  const [chip, setChip] = useState(5);
  const [mode, setMode] = useState<RouletteBetType>("straight");
  const [pending, setPending] = useState<number[]>([]);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [last, setLast] = useState<any>(null);
  const [prompt, setPrompt] = useState(false);
  const spin = trpc.guestPlay.spinRoulette.useMutation();
  const casinoReady = casino.data && casino.data.success ? casino.data : null;
  const history = last?.history ?? casinoReady?.rouletteHistory ?? [];
  const hotCold = last?.hotCold ?? casinoReady?.rouletteHotCold ?? rouletteHotCold(history.map((item: { number: number }) => item.number));
  const total = useMemo(() => bets.reduce((sum, bet) => sum + bet.amount, 0), [bets]);
  const chipOn = (number: number) => bets.filter((bet) => bet.type === "straight" && bet.numbers?.[0] === number).reduce((sum, bet) => sum + bet.amount, 0);

  useEffect(() => {
    if (casino.data && casino.data.success && !last) setLast({ history: casino.data.rouletteHistory, hotCold: casino.data.rouletteHotCold });
  }, [casino.data, last]);

  const placeNumbers = (numbers: number[], type: RouletteBetType = mode) => {
    playGameSound("chip");
    setBets((current) => [...current, { type, amount: chip, numbers }]);
  };

  const tapNumber = (number: number) => {
    if (mode === "straight") {
      placeNumbers([number], "straight");
      return;
    }
    const next = [...pending, number];
    const needed = mode === "split" ? 2 : mode === "street" ? 3 : mode === "corner" ? 4 : mode === "sixline" ? 6 : 1;
    if (next.length >= needed) {
      placeNumbers(next.slice(0, needed), mode);
      setPending([]);
    } else {
      setPending(next);
    }
  };

  const addOutside = (bet: RouletteBet) => {
    playGameSound("chip");
    setBets((current) => [...current, bet]);
  };

  const runSpin = async () => {
    if (!token || bets.length === 0) return;
    setSpinning(true);
    setLast(null);
    playGameSound("spin");
    try {
      const result = await spin.mutateAsync({ token, bets, clientSeed: "guest-roulette" });
      setLast(result);
      if (result.success) {
        playGameSound(result.won ? "win" : "lose");
        if (result.won) burstConfetti(stageRef.current);
        if (result.promptSignIn) setPrompt(true);
        setBets([]);
        onSettled?.();
        void casino.refetch();
      }
    } catch (error) {
      setLast({ success: false, message: friendlyGuestPlayError(error, "The wheel could not settle that spin. Try again.") });
    }
    window.setTimeout(() => setSpinning(false), prefersReducedMotion() ? 0 : 1700);
  };

  return (
    <section ref={stageRef} className="relative overflow-hidden rounded-[28px] border border-rose-300/20 bg-[#14080c] p-3 sm:p-5" data-testid="roulette-table">
      <div className="flex flex-col items-center gap-4 lg:flex-row lg:items-start">
        <div className="w-full max-w-[280px]">
          <PixiRouletteWheel pocketIndex={last?.success ? last.pocketIndex : null} spinning={spinning} />
          <Celebration show={Boolean(last?.success)}>
            <p className="mt-3 text-center font-mono text-2xl font-black">{last?.success ? `${last.number} ${last.color}` : "Place chips"}</p>
          </Celebration>
        </div>

        <div className="w-full">
          <div className="mb-2 flex flex-wrap gap-2">
            {(["straight", "split", "street", "corner", "sixline"] as RouletteBetType[]).map((item) => (
              <button key={item} type="button" onClick={() => { setMode(item); setPending([]); }} className={`rounded-full px-3 py-2 text-xs ${mode === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>{item}</button>
            ))}
          </div>
          <div className="roulette-board">
            <button type="button" onClick={() => tapNumber(0)} className="roulette-zero">0{chipOn(0) ? <span className="bj-chip ml-1">{chipOn(0)}</span> : null}</button>
            <div className="grid grid-cols-3 gap-1">
              {ROULETTE_BOARD_ROWS.flat().map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => tapNumber(number)}
                  className={`relative h-10 rounded text-xs font-bold ${REDS.has(number) ? "bg-rose-700" : "bg-zinc-900"} ${pending.includes(number) ? "ring-2 ring-amber-300" : ""}`}
                >
                  {number}
                  {chipOn(number) ? <span className="absolute -right-1 -top-1 rounded-full bg-amber-300 px-1 text-[10px] text-black">{chipOn(number)}</span> : null}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1">
            {[1, 2, 3].map((index) => (
              <button key={`dozen-${index}`} type="button" onClick={() => addOutside({ type: "dozen", amount: chip, index })} className="h-10 rounded bg-white/10 text-xs">{index === 1 ? "1st 12" : index === 2 ? "2nd 12" : "3rd 12"}</button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1">
            {[1, 2, 3].map((index) => (
              <button key={`col-${index}`} type="button" onClick={() => addOutside({ type: "column", amount: chip, index })} className="h-10 rounded bg-white/10 text-xs">2 to 1 · {index}</button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-6">
            <button type="button" onClick={() => addOutside({ type: "low", amount: chip })} className="h-10 rounded bg-white/10 text-xs">1-18</button>
            <button type="button" onClick={() => addOutside({ type: "even", amount: chip })} className="h-10 rounded bg-white/10 text-xs">Even</button>
            <button type="button" onClick={() => addOutside({ type: "red", amount: chip })} className="h-10 rounded bg-rose-700 text-xs">Red</button>
            <button type="button" onClick={() => addOutside({ type: "black", amount: chip })} className="h-10 rounded bg-zinc-900 text-xs">Black</button>
            <button type="button" onClick={() => addOutside({ type: "odd", amount: chip })} className="h-10 rounded bg-white/10 text-xs">Odd</button>
            <button type="button" onClick={() => addOutside({ type: "high", amount: chip })} className="h-10 rounded bg-white/10 text-xs">19-36</button>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <BetControls wager={chip} onWager={setChip} />
      </div>
      <p className="mt-2 text-xs text-white/50">On the layout: {bets.length} bets · {total} demo chips {pending.length ? `· picking ${pending.join(",")}` : ""}</p>
      <div className="mt-2 flex flex-wrap gap-1 text-[11px] text-white/60">
        {bets.map((bet, index) => <span key={`${bet.type}-${index}`} className="rounded-full border border-white/10 px-2 py-1">{bet.type} {bet.numbers?.join("-") ?? bet.index ?? ""} · {bet.amount}</span>)}
      </div>

      <div className="sticky bottom-20 z-10 mt-4 grid grid-cols-2 gap-2 sm:static">
        <button type="button" onClick={() => { setBets([]); setPending([]); }} className="h-12 rounded-xl border border-white/10">Clear chips</button>
        <button type="button" data-testid="roulette-spin" disabled={!token || spin.isPending || bets.length === 0} onClick={() => void runSpin()} className="h-12 rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">Spin wheel</button>
      </div>

      {last && last.success === false ? <p className="mt-3 text-sm text-amber-200">{last.message}</p> : null}
      {last?.success ? (
        <div className="mt-4 space-y-3" data-testid="roulette-result">
          <p className="font-semibold">{last.won ? "Win" : "No winning bets"} · {last.number} {rouletteColor(last.number)} · payout {last.payout}</p>
          <FairnessPanel result={last} />
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div data-testid="roulette-hot">
          <p className="text-xs uppercase tracking-[0.2em] text-rose-200">Hot numbers</p>
          <div className="mt-2 flex flex-wrap gap-2">{(hotCold.hot ?? []).map((row: { number: number; count: number }) => <span key={`hot-${row.number}`} className="rounded-full bg-rose-700 px-2 py-1 text-xs">{row.number} · {row.count}</span>)}</div>
        </div>
        <div data-testid="roulette-cold">
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">Cold numbers</p>
          <div className="mt-2 flex flex-wrap gap-2">{(hotCold.cold ?? []).map((row: { number: number; count: number }) => <span key={`cold-${row.number}`} className="rounded-full bg-cyan-900 px-2 py-1 text-xs">{row.number} · {row.count}</span>)}</div>
        </div>
      </div>

      <div className="mt-4" data-testid="roulette-history">
        <HistoryFeed rows={history.slice().reverse().map((item: { number: number; color: string }) => ({ label: String(item.number), tone: item.color === "red" ? "bg-rose-700" : item.color === "black" ? "bg-zinc-800" : "bg-emerald-700" }))} />
        <p className="sr-only">Recent spins</p>
      </div>
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips · European single zero</p>
      <div className="mt-3"><GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} /></div>
    </section>
  );
}
