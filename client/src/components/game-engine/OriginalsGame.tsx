import { useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { burstConfetti } from "@/lib/arcadeFx";
import { AutoBetPanel, BetControls, Celebration, FairnessPanel, GuestSignInPrompt, HistoryFeed } from "@/components/game-engine/GameEngineShell";
import { playGameSound } from "@/components/game-engine/gameSound";
import { TOWER_LAYOUT, WHEEL_SEGMENTS, type TowerDifficulty, type WheelRisk } from "@shared/guest-originals";
import { friendlyGuestPlayError } from "@/lib/guestPlayError";

type OriginalId = "mines" | "limbo" | "hilo" | "keno" | "towers" | "wheel" | "diamonds";

const GEM_COLORS: Record<string, string> = {
  red: "#fb7185",
  blue: "#60a5fa",
  green: "#34d399",
  yellow: "#fbbf24",
  purple: "#c084fc",
  cyan: "#22d3ee",
  orange: "#fb923c",
};

export function OriginalsGame({ game, token, chips, onSettled }: { game: OriginalId; token: string | null; chips: number; onSettled?: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [wager, setWager] = useState(5);
  const [mineCount, setMineCount] = useState(3);
  const [target, setTarget] = useState(2);
  const [risk, setRisk] = useState<WheelRisk>("medium");
  const [difficulty, setDifficulty] = useState<TowerDifficulty>("medium");
  const [kenoPicks, setKenoPicks] = useState<number[]>([]);
  const [table, setTable] = useState<any>(null);
  const [last, setLast] = useState<any>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [prompt, setPrompt] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const stopAuto = useRef(false);

  const startMines = trpc.guestPlay.startMines.useMutation();
  const revealMine = trpc.guestPlay.revealMine.useMutation();
  const cashoutMines = trpc.guestPlay.cashoutMines.useMutation();
  const limbo = trpc.guestPlay.playLimbo.useMutation();
  const startHilo = trpc.guestPlay.startHilo.useMutation();
  const guessHilo = trpc.guestPlay.guessHilo.useMutation();
  const cashoutHilo = trpc.guestPlay.cashoutHilo.useMutation();
  const keno = trpc.guestPlay.playKeno.useMutation();
  const startTowers = trpc.guestPlay.startTowers.useMutation();
  const climbTowers = trpc.guestPlay.climbTowers.useMutation();
  const cashoutTowers = trpc.guestPlay.cashoutTowers.useMutation();
  const wheel = trpc.guestPlay.playWheel.useMutation();
  const diamonds = trpc.guestPlay.playDiamonds.useMutation();

  const apply = (result: any) => {
    setLast(result);
    if (result?.table) setTable(result.table);
    if (!result?.success) return;
    const settled = result.payout != null && (result.table?.phase === "settled" || result.result != null || result.drawn || result.gems || result.index != null);
    if (settled || result.won != null && result.serverSeed) {
      playGameSound(result.won || result.payout > 0 ? "win" : "lose");
      if (result.won || result.payout > 0) burstConfetti(stageRef.current);
      setHistory((rows) => [`${game} ${result.payout ?? 0}`, ...rows].slice(0, 12));
      if (result.promptSignIn) setPrompt(true);
      onSettled?.();
    } else {
      playGameSound("click");
    }
  };

  const playOnce = async () => {
    if (!token) return null;
    if (game === "keno" && kenoPicks.length < 1) {
      return { success: false, message: "Pick at least 1 Keno number before playing." };
    }
    if (game === "limbo") return limbo.mutateAsync({ token, wager, target, clientSeed: "guest-limbo" });
    if (game === "keno") return keno.mutateAsync({ token, wager, picks: kenoPicks, clientSeed: "guest-keno" });
    if (game === "wheel") return wheel.mutateAsync({ token, wager, risk, clientSeed: "guest-wheel" });
    if (game === "diamonds") return diamonds.mutateAsync({ token, wager, clientSeed: "guest-diamonds" });
    if (game === "mines") return startMines.mutateAsync({ token, wager, mineCount, clientSeed: "guest-mines" });
    if (game === "hilo") return startHilo.mutateAsync({ token, wager, clientSeed: "guest-hilo" });
    return startTowers.mutateAsync({ token, wager, difficulty, clientSeed: "guest-towers" });
  };

  const run = async () => {
    try {
      const result = await playOnce();
      if (result) apply(result);
    } catch (error) {
      apply({ success: false, message: friendlyGuestPlayError(error) });
    }
  };

  const runAuto = async (opts: { rounds: number; stopWin: number; stopLoss: number }) => {
    if (!token) return;
    stopAuto.current = false;
    setAutoRunning(true);
    let net = 0;
    for (let i = 0; i < opts.rounds; i += 1) {
      if (stopAuto.current) break;
      let result;
      try {
        result = await playOnce();
      } catch (error) {
        apply({ success: false, message: friendlyGuestPlayError(error) });
        break;
      }
      if (!result) break;
      apply(result);
      if (game === "mines" && result.success) {
        const cash = await cashoutMines.mutateAsync({ token }).catch(() => null);
        if (cash) apply(cash);
        net += (cash && cash.success ? cash.payout : 0) - wager;
      } else if (game === "hilo" && result.success) {
        const guess = await guessHilo.mutateAsync({ token, guess: "higher" });
        apply(guess);
        if (guess.success && guess.table?.canCashout) {
          const cash = await cashoutHilo.mutateAsync({ token });
          apply(cash);
          net += (cash.success ? cash.payout : 0) - wager;
        } else net -= wager;
      } else if (game === "towers" && result.success) {
        const climb = await climbTowers.mutateAsync({ token, tile: 0 });
        apply(climb);
        if (climb.success && climb.table?.canCashout) {
          const cash = await cashoutTowers.mutateAsync({ token });
          apply(cash);
          net += (cash.success ? cash.payout : 0) - wager;
        } else net -= wager;
      } else {
        net += (("payout" in result ? result.payout : 0) ?? 0) - wager;
      }
      if (net >= opts.stopWin || -net >= opts.stopLoss) break;
    }
    setAutoRunning(false);
  };

  const tiles = TOWER_LAYOUT[difficulty].tiles;

  return (
    <section ref={stageRef} className="relative overflow-hidden rounded-[28px] border border-cyan-300/20 bg-[#071018] p-3 sm:p-5" data-testid={`original-${game}`}>
      <BetControls wager={wager} onWager={setWager} disabled={autoRunning} />

      {game === "mines" && (
        <div className="mt-4">
          <label className="text-xs text-white/50">Mines
            <input type="number" min={1} max={24} value={mineCount} onChange={(event) => setMineCount(Number(event.target.value) || 3)} className="ml-2 h-10 w-20 rounded-md border border-white/10 bg-black/40 px-2" />
          </label>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {Array.from({ length: 25 }, (_, tile) => (
              <button key={tile} type="button" disabled={!token || table?.phase !== "play"} onClick={() => token && void revealMine.mutateAsync({ token, tile }).then(apply).catch((error) => apply({ success: false, message: friendlyGuestPlayError(error) }))} className={`h-12 rounded-xl text-sm ${table?.revealed?.includes(tile) ? (table?.mines?.includes(tile) ? "bg-rose-700" : "bg-emerald-700") : "bg-white/10"}`}>
                {table?.revealed?.includes(tile) ? (table?.mines?.includes(tile) ? "✹" : "◆") : "·"}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-white/50">Multiplier {table?.multiplier ?? 1}x</p>
        </div>
      )}

      {game === "limbo" && (
        <label className="mt-4 block text-xs text-white/50">Target multiplier
          <input type="number" min={1.01} max={1000} step={0.01} value={target} onChange={(event) => setTarget(Number(event.target.value) || 2)} className="mt-1 h-11 w-28 rounded-md border border-white/10 bg-black/40 px-2" />
        </label>
      )}

      {game === "hilo" && (
        <div className="mt-4 text-center">
          <div className="bj-card bj-card-face mx-auto">{table?.current?.label ?? "🂠"}</div>
          <p className="mt-2 text-sm">Streak {table?.multiplier ?? 1}x</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={!token || table?.phase !== "play"} onClick={() => token && void guessHilo.mutateAsync({ token, guess: "higher" }).then(apply).catch((error) => apply({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-white/10">Higher</button>
            <button type="button" disabled={!token || table?.phase !== "play"} onClick={() => token && void guessHilo.mutateAsync({ token, guess: "lower" }).then(apply).catch((error) => apply({ success: false, message: friendlyGuestPlayError(error) }))} className="h-12 rounded-xl bg-white/10">Lower</button>
          </div>
        </div>
      )}

      {game === "keno" && (
        <div className="mt-4 grid grid-cols-8 gap-1">
          {Array.from({ length: 40 }, (_, index) => index + 1).map((number) => (
            <button key={number} type="button" onClick={() => setKenoPicks((current) => current.includes(number) ? current.filter((item) => item !== number) : current.length < 10 ? [...current, number] : current)} className={`h-9 rounded text-xs ${kenoPicks.includes(number) ? "bg-amber-300 text-black" : last?.drawn?.includes(number) ? "bg-cyan-800" : "bg-white/10"}`}>{number}</button>
          ))}
        </div>
      )}

      {game === "towers" && (
        <div className="mt-4 space-y-2">
          <div className="flex gap-2">
            {(["easy", "medium", "hard"] as TowerDifficulty[]).map((item) => (
              <button key={item} type="button" onClick={() => setDifficulty(item)} className={`rounded-full px-3 py-2 text-xs ${difficulty === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>{item}</button>
            ))}
          </div>
          {Array.from({ length: 8 }, (_, row) => (
            <div key={row} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tiles}, minmax(0, 1fr))` }}>
              {Array.from({ length: tiles }, (_, tile) => (
                <button key={tile} type="button" disabled={!token || table?.phase !== "play" || table?.row !== row} onClick={() => token && void climbTowers.mutateAsync({ token, tile }).then(apply).catch((error) => apply({ success: false, message: friendlyGuestPlayError(error) }))} className="h-10 rounded-lg bg-white/10 text-xs">
                  {table?.picks?.[row] === tile ? "▲" : "■"}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {game === "wheel" && (
        <div className="mt-4">
          <div className="flex gap-2">
            {(["low", "medium", "high"] as WheelRisk[]).map((item) => (
              <button key={item} type="button" onClick={() => setRisk(item)} className={`rounded-full px-3 py-2 text-xs ${risk === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>{item}</button>
            ))}
          </div>
          <div className="relative mx-auto mt-4 h-56 w-56">
            <div
              className="h-full w-full rounded-full border-8 border-amber-300/40"
              style={{
                background: `conic-gradient(${WHEEL_SEGMENTS[risk].map((segment, index) => {
                  const start = (index / WHEEL_SEGMENTS[risk].length) * 360;
                  const end = ((index + 1) / WHEEL_SEGMENTS[risk].length) * 360;
                  const color = last?.index === index ? "#fbbf24" : segment > 0 ? "#155e75" : "#1f2937";
                  return `${color} ${start}deg ${end}deg`;
                }).join(", ")})`,
                transform: last?.index != null ? `rotate(${-last.index * (360 / WHEEL_SEGMENTS[risk].length)}deg)` : undefined,
                transition: "transform 0.8s ease-out",
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-full bg-black/70 px-3 py-2 text-sm font-black">{last?.payoutMultiplier ?? last?.segments?.[last?.index] ?? "Spin"}x</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {WHEEL_SEGMENTS[risk].map((segment, index) => (
              <div key={`${segment}-${index}`} className={`rounded-xl p-2 text-center text-xs ${last?.index === index ? "bg-amber-300 text-black" : "bg-white/10"}`}>{segment}x</div>
            ))}
          </div>
        </div>
      )}

      {game === "diamonds" && (
        <Celebration show={Boolean(last?.gems)}>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {(last?.gems ?? ["?", "?", "?", "?", "?"]).map((gem: string, index: number) => (
              <div key={`${gem}-${index}`} className="flex h-16 flex-col items-center justify-center rounded-xl text-xs uppercase" style={{ background: GEM_COLORS[gem] ?? "rgba(255,255,255,0.08)", color: gem === "?" ? "white" : "#111827" }}>
                <span className="text-lg">◆</span>
                {gem}
              </div>
            ))}
          </div>
        </Celebration>
      )}

      <div className={`sticky bottom-24 z-10 mt-4 grid gap-2 sm:static ${game === "mines" || game === "hilo" || game === "towers" ? "grid-cols-2" : "grid-cols-1"}`}>
        <button type="button" data-testid={`play-${game}`} disabled={!token || autoRunning || (game === "keno" && kenoPicks.length < 1) || ((game === "mines" || game === "hilo" || game === "towers") && table?.phase === "play")} onClick={() => void run()} className="h-12 rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
          {game === "mines" || game === "hilo" || game === "towers" ? (table?.phase === "play" ? "Round in progress" : "Start round") : "Play"}
        </button>
        {game === "mines" || game === "hilo" || game === "towers" ? (
          <button
            type="button"
            disabled={!token || !(table?.canCashout)}
            onClick={() => {
              if (!token) return;
              if (game === "mines") void cashoutMines.mutateAsync({ token }).then(apply);
              if (game === "hilo") void cashoutHilo.mutateAsync({ token }).then(apply);
              if (game === "towers") void cashoutTowers.mutateAsync({ token }).then(apply);
            }}
            className="h-12 rounded-xl bg-white/10 font-semibold disabled:opacity-40"
          >
            Cash out
          </button>
        ) : null}
      </div>

      {game !== "mines" && game !== "hilo" && game !== "towers" ? (
        <div className="mt-4">
          <AutoBetPanel running={autoRunning} disabled={!token} onStart={(opts) => void runAuto(opts)} onStop={() => { stopAuto.current = true; }} />
        </div>
      ) : (
        <p className="mt-3 text-center text-xs text-white/40">Manual decisions only: choose each tile, card direction, or tower step yourself.</p>
      )}

      {last && !last.success ? <p className="mt-3 text-sm text-amber-200">{last.message}</p> : null}
      {last?.success ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm font-semibold">{last.won ? "Win" : last.payout > 0 ? "Settled" : "Round update"} · payout {last.payout ?? 0} demo chips</p>
          {last.result != null ? <p className="text-sm text-white/60">Limbo result {Number(last.result).toFixed(2)}x</p> : null}
          {last.hits != null ? <p className="text-sm text-white/60">Keno hits {last.hits}</p> : null}
          <FairnessPanel result={last} />
        </div>
      ) : null}
      <div className="mt-4"><HistoryFeed rows={history.map((label) => ({ label }))} /></div>
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips · no cash-out</p>
      <div className="mt-3"><GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} /></div>
    </section>
  );
}
