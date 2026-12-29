import { useEffect, useRef } from "react";
import { EUROPEAN_WHEEL, rouletteColor } from "@shared/guest-roulette";
import { prefersReducedMotion } from "@/lib/guestPlay";

export function PixiRouletteWheel({ pocketIndex, spinning }: { pocketIndex: number | null; spinning: boolean }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let destroyed = false;
    let app: { destroy: (removeView?: boolean) => void } | null = null;
    void (async () => {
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
      app = application;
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
      const target = pocketIndex == null ? 0 : -((pocketIndex + 0.5) / 37) * Math.PI * 2;
      const reduce = prefersReducedMotion();
      const start = performance.now();
      const duration = reduce ? 0 : spinning ? 1600 : 0;
      const tick = () => {
        const t = duration === 0 ? 1 : Math.min(1, (performance.now() - start) / duration);
        const ease = 1 - (1 - t) ** 3;
        wheel.rotation = ease * (Math.PI * 8 + target);
        const ballAngle = -ease * (Math.PI * 10) + target;
        ball.x = size / 2 + Math.cos(ballAngle - Math.PI / 2) * (radius * 0.9);
        ball.y = size / 2 + Math.sin(ballAngle - Math.PI / 2) * (radius * 0.9);
        if (t < 1) requestAnimationFrame(tick);
      };
      tick();
    })();
    return () => {
      destroyed = true;
      app?.destroy(true);
    };
  }, [pocketIndex, spinning]);

  return <div ref={hostRef} className="mx-auto aspect-square w-full max-w-[280px]" data-testid="pixi-roulette-wheel" />;
}
