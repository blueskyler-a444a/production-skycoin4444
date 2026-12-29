import { useState } from "react";
import { createHilo, guessHilo, type HiloState } from "@shared/casual-play-engines";
import { haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const FACES = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export default function GameHilo({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const [state, setState] = useState<HiloState>(() => createHilo(seed));

  const call = (choice: "higher" | "lower") => {
    const next = guessHilo(state, choice);
    setState(next);
    onHud({ score: next.score, combo: next.combo, moves: Math.max(1, next.moves) });
    if (next.over) {
      playTone(next.combo > 0 && next.moves >= 24 ? "win" : "fail", muted);
      haptic([8, 20, 8]);
      shakeElement(document.querySelector("[data-testid='game-hilo']") as HTMLElement | null);
      onFinish({ score: next.score, combo: next.combo, moves: Math.max(1, next.moves) });
    } else {
      playTone(next.combo > 2 ? "combo" : "score", muted);
      haptic(10);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[390px] space-y-4" data-testid="game-hilo">
      <div className="rounded-3xl border border-white/10 bg-black/40 p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-wider text-white/40">Current card</p>
        <p className="mt-2 text-6xl font-black text-amber-200">{FACES[state.card]}</p>
        <p className="mt-2 text-xs text-white/45">Ace is low. Ties never appear.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="h-14 rounded-2xl bg-cyan-400/20 text-lg font-black" disabled={state.over} onClick={() => call("higher")}>Higher</button>
        <button type="button" className="h-14 rounded-2xl bg-amber-300/20 text-lg font-black" disabled={state.over} onClick={() => call("lower")}>Lower</button>
      </div>
      <p className="text-center text-xs text-white/45">Keep climbing. One miss ends the run, then Play again is one tap.</p>
    </div>
  );
}
