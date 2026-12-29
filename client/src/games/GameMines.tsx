import { useState } from "react";
import { createSweep, flagSweep, revealSweep, sweepCount, type SweepState } from "@shared/casual-play-engines";
import { burstParticles, haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

export default function GameMines({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const [state, setState] = useState<SweepState>(() => createSweep(seed));
  const [flagMode, setFlagMode] = useState(false);

  const publish = (next: SweepState, root?: HTMLElement | null) => {
    setState(next);
    onHud({ score: next.score, combo: next.won ? 1 : 0, moves: Math.max(1, next.moves) });
    if (next.over) {
      playTone(next.won ? "win" : "fail", muted);
      haptic(next.won ? [12, 30, 12] : [8, 20, 8]);
      if (next.won) burstParticles(root ?? null, "#34d399");
      else shakeElement(root ?? null);
      onFinish({ score: next.score, combo: next.won ? 1 : 0, moves: Math.max(1, next.moves) });
    } else {
      playTone("tap", muted);
      haptic(8);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[390px]" data-testid="game-mines">
      <div className="mb-3 flex gap-2">
        <button type="button" className={`flex-1 rounded-xl py-2 text-sm ${flagMode ? "bg-white/10" : "bg-cyan-400/20"}`} onClick={() => setFlagMode(false)}>Reveal</button>
        <button type="button" className={`flex-1 rounded-xl py-2 text-sm ${flagMode ? "bg-amber-300/20" : "bg-white/10"}`} onClick={() => setFlagMode(true)}>Flag</button>
      </div>
      <div className="grid grid-cols-8 gap-1 rounded-2xl border border-white/10 bg-black/40 p-2">
        {state.revealed.map((open, index) => {
          const flagged = state.flagged[index];
          const mine = state.mines[index];
          const count = open && !mine ? sweepCount(state, index) : 0;
          return (
            <button
              key={index}
              type="button"
              className={`aspect-square rounded-md text-[11px] font-black ${open ? (mine ? "bg-rose-600" : "bg-white/10") : flagged ? "bg-amber-400/30" : "bg-cyan-500/20"}`}
              onClick={(event) => publish(flagMode ? flagSweep(state, index) : revealSweep(state, index), event.currentTarget.parentElement)}
            >
              {open ? (mine ? "✹" : count || "") : flagged ? "⚑" : ""}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-xs text-white/45">Tap to reveal. Switch to Flag on a phone. First tap is always safe.</p>
    </div>
  );
}
