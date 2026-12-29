import { useEffect, useRef, useState } from "react";
import { create2048, move2048, type Board2048, type Dir } from "@shared/casual-play-engines";
import { useSwipe } from "@/hooks/useSwipe";
import { burstParticles, haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const TILE: Record<number, string> = {
  0: "bg-white/5 text-transparent",
  2: "bg-cyan-500/20 text-cyan-100",
  4: "bg-cyan-400/30 text-cyan-50",
  8: "bg-amber-400/30 text-amber-50",
  16: "bg-amber-500/40 text-white",
  32: "bg-orange-500/50 text-white",
  64: "bg-rose-500/50 text-white",
  128: "bg-fuchsia-500/50 text-white",
  256: "bg-violet-500/60 text-white",
  512: "bg-indigo-500/60 text-white",
  1024: "bg-emerald-400/70 text-black",
  2048: "bg-lime-300 text-black",
};

export default function Game2048({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const [board, setBoard] = useState<Board2048>(() => create2048(seed));
  const moves = useRef(0);
  const combo = useRef(0);
  const finished = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  const apply = (dir: Dir) => {
    setBoard((current) => {
      const next = move2048(current, dir);
      if (next.score === current.score && next.cells.every((value, i) => value === current.cells[i])) return current;
      moves.current += 1;
      if (next.score > current.score) {
        combo.current += 1;
        playTone(combo.current > 2 ? "combo" : "score", muted);
        haptic(10);
        burstParticles(root.current);
      } else {
        combo.current = 0;
        playTone("tap", muted);
      }
      onHud({ score: next.score, combo: combo.current, moves: moves.current });
      if (next.over && !finished.current) {
        finished.current = true;
        playTone("fail", muted);
        shakeElement(root.current);
        onFinish({ score: next.score, combo: combo.current, moves: moves.current });
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
      const dir = map[event.key];
      if (!dir) return;
      event.preventDefault();
      apply(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [muted]);

  const swipe = useSwipe(apply);

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[390px]" data-testid="game-2048" {...swipe}>
      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-black/40 p-2">
        {board.cells.map((value, index) => (
          <div key={index} className={`flex aspect-square items-center justify-center rounded-xl text-lg font-black transition-transform duration-150 ${TILE[value] ?? "bg-lime-200 text-black"}`}>
            {value || ""}
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <span />
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => apply("up")}>Up</button>
        <span />
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => apply("left")}>Left</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => apply("down")}>Down</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => apply("right")}>Right</button>
      </div>
      <p className="mt-3 text-center text-xs text-white/45">Swipe, tap a direction, or use arrow keys. Merge matching tiles.</p>
    </div>
  );
}
