import { useEffect, useRef } from "react";
import { Graphics } from "pixi.js";
import { STACK_COLS, STACK_ROWS, createStack, dropStack, moveStack, rotateStack, type StackState } from "@shared/casual-play-engines";
import { usePixiApp } from "@/hooks/usePixiApp";
import { useSwipe } from "@/hooks/useSwipe";
import { haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const CELL = 28;
const WIDTH = STACK_COLS * CELL;
const HEIGHT = STACK_ROWS * CELL;
const COLORS = [0x000000, 0x22d3ee, 0xf59e0b, 0xa78bfa, 0x34d399, 0xfb7185, 0x60a5fa, 0xf472b6];

export default function GameStack({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const { hostRef, appRef } = usePixiApp(WIDTH, HEIGHT);
  const state = useRef<StackState>(createStack(seed));
  const moves = useRef(0);
  const done = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);

  const publish = (next: StackState) => {
    if (done.current || next === state.current) return;
    state.current = next;
    moves.current += 1;
    onHud({ score: next.score, combo: next.combo, moves: moves.current });
    if (next.combo > 0) {
      playTone("combo", muted);
      haptic(12);
    }
    if (next.over && !done.current) {
      done.current = true;
      playTone("fail", muted);
      shakeElement(wrap.current);
      onFinish({ score: next.score, combo: next.combo, moves: moves.current });
    }
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!done.current) publish(moveStack(state.current, 0, 1));
    }, 520);
    return () => window.clearInterval(timer);
  }, [muted]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (done.current) return;
      if (event.key === "ArrowLeft") publish(moveStack(state.current, -1, 0));
      if (event.key === "ArrowRight") publish(moveStack(state.current, 1, 0));
      if (event.key === "ArrowDown") publish(moveStack(state.current, 0, 1));
      if (event.key === "ArrowUp" || event.key === " ") {
        event.preventDefault();
        publish(rotateStack(state.current));
      }
      if (event.key === "Enter") publish(dropStack(state.current));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [muted]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const app = appRef.current;
      if (app) {
        app.stage.removeChildren();
        const g = new Graphics();
        g.rect(0, 0, WIDTH, HEIGHT);
        g.fill(0x07090d);
        for (let y = 0; y < STACK_ROWS; y += 1) {
          for (let x = 0; x < STACK_COLS; x += 1) {
            g.rect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
            g.fill(0x111827);
          }
        }
        const current = state.current;
        current.grid.forEach((row, y) => row.forEach((cell, x) => {
          if (!cell) return;
          g.rect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
          g.fill(COLORS[cell] ?? 0x22d3ee);
        }));
        current.piece.cells.forEach(([x, y]) => {
          g.rect((current.x + x) * CELL + 1, (current.y + y) * CELL + 1, CELL - 2, CELL - 2);
          g.fill(COLORS[current.piece.id] ?? 0xf8fafc);
        });
        app.stage.addChild(g);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [appRef]);

  const swipe = useSwipe((dir) => {
    if (done.current) return;
    if (dir === "left") publish(moveStack(state.current, -1, 0));
    if (dir === "right") publish(moveStack(state.current, 1, 0));
    if (dir === "down") publish(dropStack(state.current));
    if (dir === "up") publish(rotateStack(state.current));
  });

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[390px]" data-testid="game-stack" {...swipe}>
      <div ref={hostRef} className="mx-auto overflow-hidden rounded-2xl border border-white/10" />
      <p className="mt-2 text-center text-xs text-white/45">← → move · ↑ rotate · ↓ soft drop · Enter hard drop</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => publish(moveStack(state.current, -1, 0))}>Left</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => publish(rotateStack(state.current))}>Rotate</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => publish(moveStack(state.current, 1, 0))}>Right</button>
        <button type="button" className="rounded-lg bg-cyan-400/20 py-2 text-sm" onClick={() => publish(dropStack(state.current))}>Drop</button>
      </div>
    </div>
  );
}
