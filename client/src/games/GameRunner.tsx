import { useEffect, useRef } from "react";
import { Graphics } from "pixi.js";
import { mulberry32 } from "@shared/casual-play";
import { usePixiApp } from "@/hooks/usePixiApp";
import { haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const W = 320;
const H = 220;

type Obstacle = { x: number; w: number; h: number };

export default function GameRunner({ seed, muted, reducedMotion, onHud, onFinish }: CasualGameHandle) {
  const { hostRef, appRef } = usePixiApp(W, H);
  const wrap = useRef<HTMLDivElement>(null);
  const player = useRef({ y: 160, vy: 0, grounded: true });
  const obstacles = useRef<Obstacle[]>([]);
  const rng = useRef(mulberry32(seed));
  const score = useRef(0);
  const combo = useRef(0);
  const moves = useRef(0);
  const alive = useRef(true);
  const started = useRef(false);
  const speed = useRef(3.2);

  const jump = () => {
    if (!alive.current || !player.current.grounded) return;
    started.current = true;
    player.current.vy = reducedMotion ? -7.2 : -8.6;
    player.current.grounded = false;
    moves.current += 1;
    playTone("tap", muted);
    haptic(8);
  };

  useEffect(() => {
    obstacles.current = [{ x: 280, w: 18, h: 28 }, { x: 430, w: 22, h: 36 }];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " || event.key === "ArrowUp") {
        event.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (alive.current && started.current) {
        player.current.vy += 0.45;
        player.current.y += player.current.vy;
        if (player.current.y >= 160) {
          player.current.y = 160;
          player.current.vy = 0;
          player.current.grounded = true;
        }
        speed.current = Math.min(7.5, speed.current + 0.0015);
        score.current += 1;
        for (const obstacle of obstacles.current) {
          obstacle.x -= speed.current;
          if (obstacle.x < -30) {
            obstacle.x = W + 40 + rng.current() * 120;
            obstacle.h = 22 + Math.floor(rng.current() * 24);
            combo.current += 1;
            playTone("score", muted);
          }
          const hit = obstacle.x < 58 && obstacle.x + obstacle.w > 36 && player.current.y + 18 > 188 - obstacle.h;
          if (hit) {
            alive.current = false;
            playTone("fail", muted);
            shakeElement(wrap.current);
            onFinish({ score: score.current, combo: combo.current, moves: Math.max(1, moves.current) });
          }
        }
        onHud({ score: score.current, combo: combo.current, moves: Math.max(1, moves.current) });
      }
      const app = appRef.current;
      if (app) {
        app.stage.removeChildren();
        const g = new Graphics();
        g.rect(0, 0, W, H);
        g.fill(0x07090d);
        g.rect(0, 188, W, 32);
        g.fill(0x164e63);
        g.roundRect(36, player.current.y, 22, 28, 6);
        g.fill(0xf59e0b);
        for (const obstacle of obstacles.current) {
          g.rect(obstacle.x, 188 - obstacle.h, obstacle.w, obstacle.h);
          g.fill(0xfb7185);
        }
        app.stage.addChild(g);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [appRef, muted, onFinish, onHud]);

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[390px]" data-testid="game-runner">
      <button type="button" className="block w-full" onClick={jump} aria-label="Jump">
        <div ref={hostRef} className="overflow-hidden rounded-2xl border border-white/10" />
      </button>
      <p className="mt-3 text-center text-xs text-white/45">Tap or press space to jump. Keep the run alive.</p>
    </div>
  );
}
