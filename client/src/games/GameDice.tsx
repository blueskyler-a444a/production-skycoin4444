import { useState } from "react";
import { createDice, rerollDice, settleDice, toggleDiceHold, type DiceState } from "@shared/casual-play-engines";
import { burstParticles, haptic, playTone } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

export default function GameDice({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const [state, setState] = useState<DiceState>(() => createDice(seed));

  const finish = (next: DiceState) => {
    setState(next);
    onHud({ score: next.score, combo: next.dice.filter((face, index, all) => all.indexOf(face) !== index).length, moves: Math.max(1, next.moves) });
    playTone("win", muted);
    haptic([12, 24, 12]);
    burstParticles(document.querySelector("[data-testid='game-dice']") as HTMLElement | null, "#f59e0b");
    onFinish({ score: next.score, combo: 1, moves: Math.max(1, next.moves) });
  };

  const roll = () => {
    const next = rerollDice(state);
    if (next.over) finish(next);
    else {
      setState(next);
      onHud({ score: next.score, combo: 0, moves: next.moves });
      playTone("tap", muted);
      haptic(8);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[390px] space-y-4" data-testid="game-dice">
      <p className="text-center text-sm text-white/60">Daily target sum <span className="font-black text-amber-200">{state.target}</span> · rolls left {state.rollsLeft}</p>
      <div className="grid grid-cols-5 gap-2">
        {state.dice.map((face, index) => (
          <button
            key={index}
            type="button"
            className={`aspect-square rounded-2xl text-2xl font-black ${state.held[index] ? "bg-amber-300 text-black" : "bg-white/10"}`}
            onClick={() => setState(toggleDiceHold(state, index))}
          >
            {face}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="h-12 rounded-2xl bg-cyan-400/20 font-black" disabled={state.over} onClick={roll}>Reroll</button>
        <button type="button" className="h-12 rounded-2xl bg-white/10 font-black" disabled={state.over} onClick={() => finish(settleDice(state))}>Bank score</button>
      </div>
      <p className="text-center text-xs text-white/45">Tap dice to hold. Match the target or bank early.</p>
    </div>
  );
}
