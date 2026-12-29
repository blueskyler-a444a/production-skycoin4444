import { useEffect, useRef } from "react";
import { Graphics } from "pixi.js";
import { mulberry32 } from "@shared/casual-play";
import { usePixiApp } from "@/hooks/usePixiApp";
import { haptic, playTone, shakeElement } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const W = 320;
const H = 420;

type Pipe = { x: number; gapY: number };

export default function GameFlap({ seed, muted, reducedMotion, onHud, onFinish }: CasualGameHandle) {
  const { hostRef, appRef } = usePixiApp(W, H);
  const wrap = useRef<HTMLDivElement>(null);
  const bird = useRef({ y: H / 2, v: 0 });
  const pipes = useRef<Pipe[]>([]);
  const rng = useRef(mulberry32(seed));
  const score = useRef(0);
  const combo = useRef(0);
  const moves = useRef(0);
  const alive = useRef(true);
  const started = useRef(false);

  const flap = () => {
    if (!alive.current) return;
    started.current = true;
    bird.current.v = reducedMotion ? -4.2 : -5.4;
    moves.current += 1;
    playTone("tap", muted);
    haptic(8);
  };

  useEffect(() => {
    pipes.current = [0, 1, 2].map((i) => ({ x: 220 + i * 140, gapY: 90 + rng.current() * 180 }));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " || event.key === "ArrowUp") {
        event.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(32, now - last) / 16.67;
      last = now;
      if (alive.current && started.current) {
        bird.current.v += 0.28 * dt;
        bird.current.y += bird.current.v * dt;
        for (const pipe of pipes.current) {
          pipe.x -= 2.2 * dt;
          if (pipe.x < -40) {
            pipe.x += 420;
            pipe.gapY = 80 + rng.current() * 200;
            score.current += 1;
            combo.current += 1;
            playTone("score", muted);
            haptic(10);
          }
        }
        const hitPipe = pipes.current.some((pipe) => pipe.x < 78 && pipe.x > 18 && (bird.current.y < pipe.gapY || bird.current.y > pipe.gapY + 110));
        if (bird.current.y < 8 || bird.current.y > H - 8 || hitPipe) {
          alive.current = false;
          playTone("fail", muted);
          shakeElement(wrap.current);
          onFinish({ score: score.current, combo: combo.current, moves: moves.current });
        }
        onHud({ score: score.current, combo: combo.current, moves: moves.current });
      }
      const app = appRef.current;
      if (app) {
        app.stage.removeChildren();
        const g = new Graphics();
        g.rect(0, 0, W, H);
        g.fill(0x071018);
        for (const pipe of pipes.current) {
          g.rect(pipe.x, 0, 36, pipe.gapY);
          g.fill(0x22d3ee);
          g.rect(pipe.x, pipe.gapY + 110, 36, H);
          g.fill(0x22d3ee);
        }
        g.circle(56, bird.current.y, 12);
        g.fill(0xf59e0b);
        app.stage.addChild(g);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [appRef, muted, onFinish, onHud]);

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[390px]" data-testid="game-flap">
      <button type="button" className="block w-full" onClick={flap} aria-label="Tap to fly">
        <div ref={hostRef} className="overflow-hidden rounded-2xl border border-white/10" />
      </button>
      <p className="mt-3 text-center text-xs text-white/45">Tap, click, or press space. Thread the gaps.</p>
    </div>
  );
}
