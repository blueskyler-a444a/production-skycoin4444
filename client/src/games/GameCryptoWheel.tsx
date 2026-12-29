import { useMemo, useState } from "react";
import type { CasualGameHandle } from "./types";

const SLICES = [0, 10, 25, 50, 100];

function makeResults(seed: number) {
  let state = seed >>> 0;
  return Array.from({ length: 5 }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return SLICES[Math.floor((state / 4294967296) * SLICES.length)]!;
  });
}

export default function GameCryptoWheel({ seed, onHud, onFinish }: CasualGameHandle) {
  const results = useMemo(() => makeResults(seed), [seed]);
  const [spins, setSpins] = useState(0);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<number | null>(null);

  const spin = () => {
    if (spins >= results.length) return;
    const value = results[spins]!;
    const nextScore = score + value;
    const nextSpins = spins + 1;
    setLast(value);
    setScore(nextScore);
    setSpins(nextSpins);
    onHud({ score: nextScore, combo: value >= 50 ? 1 : 0, moves: nextSpins });
    if (nextSpins === results.length) onFinish({ score: nextScore, combo: value >= 50 ? 1 : 0, moves: nextSpins });
  };

  return (
    <div className="mx-auto w-full max-w-[390px] space-y-4 text-center" data-testid="game-crypto-wheel">
      <div className="mx-auto flex aspect-square max-w-[260px] items-center justify-center rounded-full border-8 border-cyan-300/40 bg-[conic-gradient(#164e63_0_20%,#155e75_20%_40%,#0e7490_40%_60%,#164e63_60%_80%,#155e75_80%)] shadow-[0_0_40px_rgba(34,211,238,0.12)]">
        <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border border-white/20 bg-slate-950">
          <span className="text-3xl">✦</span><span className="text-[10px] font-bold tracking-widest">SKY WHEEL</span>
        </div>
      </div>
      <p className="text-sm text-white/60" aria-live="polite">Spin {spins + 1 > 5 ? 5 : spins + 1} of 5 · virtual arcade points only</p>
      <div className="flex justify-center gap-2">{[0, 10, 25, 50, 100].map((value) => <span key={value} className="rounded-full border border-white/10 px-2 py-1 text-xs">{value}</span>)}</div>
      <button type="button" disabled={spins >= 5} onClick={spin} aria-label={spins >= 5 ? "Challenge complete" : `Spin wheel, ${5 - spins} spins remaining`} className="w-full rounded-xl bg-cyan-300 px-5 py-3 font-black text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40">{spins >= 5 ? "Challenge complete" : "Spin wheel"}</button>
      <div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-white/45">LAST SPIN</p><p className="text-2xl font-black">{last ?? "—"}</p></div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs text-white/45">TOTAL POINTS</p><p className="text-2xl font-black">{score}</p></div></div>
      <p role="status" aria-live="polite" className="text-xs text-white/45">No deposits, cash prizes, or transferable token rewards. {last === null ? "Ready for your first spin." : `Last spin: ${last} virtual points.`}</p>
    </div>
  );
}
