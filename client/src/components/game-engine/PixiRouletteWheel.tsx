import { useEffect, useRef, useState } from "react";
import "pixi.js/unsafe-eval";
import { EUROPEAN_WHEEL, rouletteColor } from "@shared/guest-roulette";
import { rouletteLandingRotation } from "@shared/roulette-wheel";
import { prefersReducedMotion } from "@/lib/guestPlay";
import { RouletteWheelFallback } from "./RouletteWheelFallback";

type PixiApp = {
  destroy: (removeView?: boolean) => void;
  canvas: HTMLCanvasElement;
  stage: { addChild: (child: unknown) => void };
  ticker: { add: (fn: () => void) => void; remove: (fn: () => void) => void };
};

export function PixiRouletteWheel({ pocketIndex, spinning }: { pocketIndex: number | null; spinning: boolean }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ pocketIndex, spinning });
  const [failed, setFailed] = useState(false);
  stateRef.current = { pocketIndex, spinning };

  useEffect(() => {
    const host = hostRef.current;
    if (!host || failed) return;
    let destroyed = false;
    let app: PixiApp | null = null;
    let raf = 0;

    void (async () => {
      try {
        const PIXI = await import("pixi.js");
        if (destroyed || !hostRef.current) return;
        const size = Math.min(280, host.clientWidth || 240);
        const application = new PIXI.Application();
        await application.init({ width: size, height: size, backgroundAlpha: 0, antialias: true });
        if (destroyed) {
          application.destroy(true);
          return;
        }
        host.innerHTML = "";
        host.appendChild(application.canvas);
        app = application as unknown as PixiApp;

        const wheel = new PIXI.Container();
        wheel.x = size / 2;
        wheel.y = size / 2;
        application.stage.addChild(wheel);
        const radius = size * 0.42;
        EUROPEAN_WHEEL.forEach((number, index) => {
          const start = (index / 37) * Math.PI * 2 - Math.PI / 2;
          const end = ((index + 1) / 37) * Math.PI * 2 - Math.PI / 2;
          const color = rouletteColor(number) === "green" ? 0x047857 : rouletteColor(number) === "red" ? 0xbe123c : 0x111827;
          const slice = new PIXI.Graphics();
          slice.moveTo(0, 0);
          slice.arc(0, 0, radius, start, end);
          slice.closePath();
          slice.fill(color);
          wheel.addChild(slice);
          const label = new PIXI.Text({ text: String(number), style: { fill: 0xffffff, fontSize: 9, fontWeight: "700" } });
          const mid = (start + end) / 2;
          label.x = Math.cos(mid) * (radius * 0.78) - 6;
          label.y = Math.sin(mid) * (radius * 0.78) - 6;
          wheel.addChild(label);
        });
        const hub = new PIXI.Graphics();
        hub.circle(0, 0, radius * 0.28);
        hub.fill(0xfbbf24);
        wheel.addChild(hub);
        const ball = new PIXI.Graphics();
        ball.circle(0, 0, 6);
        ball.fill(0xf8fafc);
        application.stage.addChild(ball);

        let freeSpin = 0;
        let landFrom = 0;
        let landTo = 0;
        let landStarted = 0;
        let landing = false;
        let lastPocket: number | null = null;

        const placeBall = (angle: number) => {
          ball.x = size / 2 + Math.cos(angle - Math.PI / 2) * (radius * 0.9);
          ball.y = size / 2 + Math.sin(angle - Math.PI / 2) * (radius * 0.9);
        };
        const placeBallAtTop = () => placeBall(0);

        const tick = () => {
          if (destroyed) return;
          const { pocketIndex: pocket, spinning: isSpinning } = stateRef.current;
          const reduce = prefersReducedMotion();
          if (isSpinning && pocket == null) {
            landing = false;
            freeSpin += reduce ? 0 : 0.18;
            wheel.rotation = freeSpin;
            placeBall(-freeSpin * 1.25);
          } else if (pocket != null && (isSpinning || lastPocket !== pocket)) {
            if (!landing || lastPocket !== pocket) {
              landing = true;
              landFrom = wheel.rotation;
              landTo = landFrom + rouletteLandingRotation(pocket, reduce ? 0 : 4);
              landStarted = performance.now();
              lastPocket = pocket;
            }
            const duration = reduce ? 0 : 1600;
            const t = duration === 0 ? 1 : Math.min(1, (performance.now() - landStarted) / duration);
            const ease = 1 - (1 - t) ** 3;
            wheel.rotation = landFrom + (landTo - landFrom) * ease;
            placeBall((1 - ease) * -wheel.rotation * 1.15);
            if (t >= 1) {
              landing = false;
              placeBallAtTop();
            }
          } else if (!isSpinning && pocket != null) {
            wheel.rotation = rouletteLandingRotation(pocket, 0);
            placeBallAtTop();
          } else {
            placeBallAtTop();
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        if (!destroyed) setFailed(true);
      }
    })();

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      app?.destroy(true);
    };
  }, [failed]);

  if (failed) return <RouletteWheelFallback pocketIndex={pocketIndex} spinning={spinning} />;

  return <div ref={hostRef} className="mx-auto aspect-square w-full max-w-[280px]" data-testid="pixi-roulette-wheel" />;
}
