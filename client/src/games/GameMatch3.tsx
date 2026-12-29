import { useEffect, useRef, useState } from "react";
import { Graphics } from "pixi.js";
import { createMatch3, swapMatch3, type MatchState } from "@shared/casual-play-engines";
import { usePixiApp } from "@/hooks/usePixiApp";
import { burstParticles, haptic, playTone } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const SIZE = 7;
const CELL = 42;
const PX = SIZE * CELL;
const COLORS = [0x000000, 0x22d3ee, 0xf59e0b, 0xa78bfa, 0x34d399, 0xfb7185];

export default function GameMatch3({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const { hostRef, appRef } = usePixiApp(PX, PX);
  const [state, setState] = useState<MatchState>(() => createMatch3(seed, SIZE));
  const selected = useRef<number | null>(null);
  const moves = useRef(0);
  const finished = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const latestState = useRef(state);
  latestState.current = state;
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  // The round clock is one-shot; score updates must not reset the 60-second timer.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const finalState = latestState.current;
      finishRef.current({
        score: finalState.score,
        combo: finalState.combo,
        moves: Math.max(1, moves.current),
      });
    }, 60_000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const app = appRef.current;
      if (app) {
        app.stage.removeChildren();
        const g = new Graphics();
        g.rect(0, 0, PX, PX);
        g.fill(0x07090d);
        state.cells.forEach((cell, index) => {
          const x = (index % SIZE) * CELL;
          const y = Math.floor(index / SIZE) * CELL;
          g.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 8);
          g.fill(COLORS[cell] ?? 0xffffff);
        });
        app.stage.addChild(g);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [appRef, state]);

  const tapIndex = (index: number) => {
    if (finished.current || index < 0 || index >= SIZE * SIZE) return;
    if (selected.current == null) {
      selected.current = index;
      return;
    }
    const next = swapMatch3(state, selected.current, index);
    selected.current = null;
    if (next === state) return;
    moves.current += 1;
    setState(next);
    onHud({ score: next.score, combo: next.combo, moves: moves.current });
    playTone(next.combo > 1 ? "combo" : "score", muted);
    haptic(10);
    burstParticles(wrap.current, "#a78bfa");
  };

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[390px]" data-testid="game-match3">
      <div
        ref={hostRef}
        className="overflow-hidden rounded-2xl border border-white/10"
        onClick={(event) => {
          const rect = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
          const x = Math.floor(((event.clientX - rect.left) / rect.width) * SIZE);
          const y = Math.floor(((event.clientY - rect.top) / rect.height) * SIZE);
          tapIndex(y * SIZE + x);
        }}
      />
      <p className="mt-3 text-center text-xs text-white/45">Tap two neighbors to swap. 60-second cascade rounds.</p>
    </div>
  );
}
