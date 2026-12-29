import { useMemo, useState } from "react";
import type { CasualGameHandle } from "./types";

function makeMoves(seed: number) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let value = 100;
  return Array.from({ length: 8 }, () => {
    const up = random() >= 0.48;
    value = Math.max(35, Math.round(value * (up ? 1 + random() * 0.12 : 1 - random() * 0.1)));
    return { up, value };
  });
}

export default function GameCryptoHighLow({ seed, onHud, onFinish }: CasualGameHandle) {
  const moves = useMemo(() => makeMoves(seed), [seed]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [message, setMessage] = useState("Will the simulated index move up or down?");
  const [history, setHistory] = useState<number[]>([100]);

  const guess = (direction: "up" | "down") => {
    if (round >= moves.length) return;
    const outcome = moves[round]!;
    const correct = direction === (outcome.up ? "up" : "down");
    const nextScore = score + (correct ? 100 : 0);
    const nextCombo = correct ? combo + 1 : 0;
    const nextBest = Math.max(bestCombo, nextCombo);
    const nextRound = round + 1;
    setScore(nextScore);
    setCombo(nextCombo);
    setBestCombo(nextBest);
    setRound(nextRound);
    setHistory((items) => [...items, outcome.value]);
    setMessage(correct ? "Correct call! +100 practice points." : "Not this time. No points lost.");
    onHud({ score: nextScore, combo: nextCombo, moves: nextRound });
    if (nextRound === moves.length) {
      onFinish({ score: nextScore, combo: nextBest, moves: nextRound });
      setMessage(`Challenge complete · ${nextScore} practice points.`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[420px] space-y-4" data-testid="game-crypto-highlow">
      <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/5 p-4">
        <div className="flex items-center justify-between text-xs text-white/55"><span>SIMULATED BTC INDEX</span><span>ROUND {Math.min(round + 1, 8)}/8</span></div>
        <p className="mt-2 font-mono text-3xl font-black text-cyan-200">{history[history.length - 1]?.toFixed(0)} <span className="text-sm text-white/45">index pts</span></p>
        <div role="img" aria-label="Generated simulated index history chart" className="mt-4 flex h-20 items-end gap-1">
          {history.map((value, index) => <div key={index} className="flex-1 rounded-t bg-cyan-300/60" style={{ height: `${Math.max(12, value / 180 * 100)}%` }} />)}
        </div>
        <p className="mt-2 text-[11px] text-amber-200/80">Generated game data only · not a live BTC price feed.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={round >= 8} onClick={() => guess("up")} aria-label="Guess that the simulated index will move higher" className="rounded-xl border border-emerald-300/30 bg-emerald-400/10 p-4 font-bold text-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-40">↑ Higher</button>
        <button type="button" disabled={round >= 8} onClick={() => guess("down")} aria-label="Guess that the simulated index will move lower" className="rounded-xl border border-rose-300/30 bg-rose-400/10 p-4 font-bold text-rose-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-40">↓ Lower</button>
      </div>
      <div className="flex justify-between text-sm text-white/60"><span>Score: {score}/800</span><span>Combo: {combo}</span></div>
      <p role="status" className="min-h-6 text-center text-sm text-white/70" aria-live="polite">{message}</p>
      {round >= 8 && <p className="text-center text-xs text-cyan-200">Daily challenge complete. Restart for another session.</p>}
    </div>
  );
}
