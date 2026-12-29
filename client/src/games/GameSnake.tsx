import { useEffect, useRef } from "react";
import { Graphics } from "pixi.js";
import { createSnake, stepSnake, type Dir, type SnakeState } from "@shared/casual-play-engines";
import { usePixiApp } from "@/hooks/usePixiApp";
import { useSwipe } from "@/hooks/useSwipe";
import { haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const SIZE = 360;
const CELL = SIZE / 16;

export default function GameSnake({ seed, muted, onHud, onFinish }: CasualGameHandle) {
  const { hostRef, appRef } = usePixiApp(SIZE, SIZE);
  const state = useRef<SnakeState>(createSnake(seed));
  const queued = useRef<Dir | undefined>(undefined);
  const moves = useRef(0);
  const done = useRef(false);
  const started = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);

  const turn = (dir: Dir) => {
    started.current = true;
    queued.current = dir;
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
      if (map[event.key]) {
        event.preventDefault();
        turn(map[event.key]!);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (done.current || !started.current) return;
      const next = stepSnake(state.current, queued.current);
      queued.current = undefined;
      state.current = next;
      moves.current += 1;
      onHud({ score: next.score, combo: next.combo, moves: moves.current });
      if (next.combo > 0 && next.score > 0) {
        playTone(next.combo > 2 ? "combo" : "score", muted);
        haptic(8);
      }
      if (!next.alive) {
        done.current = true;
        playTone("fail", muted);
        shakeElement(wrap.current);
        onFinish({ score: next.score, combo: next.combo, moves: moves.current });
      }
    }, 140);
    return () => window.clearInterval(timer);
  }, [muted, onFinish, onHud]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const app = appRef.current;
      if (app) {
        app.stage.removeChildren();
        const g = new Graphics();
        g.rect(0, 0, SIZE, SIZE);
        g.fill(0x07090d);
        const snake = state.current;
        g.rect(snake.food.x * CELL + 2, snake.food.y * CELL + 2, CELL - 4, CELL - 4);
        g.fill(0xf59e0b);
        snake.body.forEach((part, index) => {
          g.rect(part.x * CELL + 1, part.y * CELL + 1, CELL - 2, CELL - 2);
          g.fill(index === 0 ? 0x67e8f9 : 0x22d3ee);
        });
        app.stage.addChild(g);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [appRef]);

  const swipe = useSwipe(turn);

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[390px]" data-testid="game-snake" {...swipe}>
      <div ref={hostRef} className="overflow-hidden rounded-2xl border border-white/10" />
      <p className="mt-2 text-center text-xs text-white/45">Swipe, tap a direction, or use arrow keys to start.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <span />
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => turn("up")}>Up</button>
        <span />
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => turn("left")}>Left</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => turn("down")}>Down</button>
        <button type="button" className="rounded-lg bg-white/10 py-2 text-sm" onClick={() => turn("right")}>Right</button>
      </div>
    </div>
  );
}
