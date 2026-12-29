import { useEffect, useRef, useState } from "react";
import "pixi.js/unsafe-eval";
import { prefersReducedMotion } from "@/lib/guestPlay";

function CrashGraphFallback({ crashPoint, cashoutAt }: { crashPoint: number; cashoutAt: number }) {
  const width = 360;
  const height = 180;
  const points = Array.from({ length: 24 }, (_, index) => {
    const p = (index + 1) / 24;
    const value = 1 + (crashPoint - 1) * p;
    const x = 16 + p * (width - 32);
    const y = height - 16 - ((value - 1) / Math.max(1, crashPoint)) * (height - 36);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto h-[180px] w-full max-w-[360px]" data-testid="crash-graph-fallback" role="img" aria-label="Crash graph">
      <polyline fill="none" stroke={crashPoint >= cashoutAt ? "#34d399" : "#f43f5e"} strokeWidth="3" points={`16,${height - 16} ${points}`} />
    </svg>
  );
}

export function PixiCrashGraph({ crashPoint, cashoutAt }: { crashPoint?: number | null; cashoutAt: number }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || crashPoint == null || failed) return;
    let destroyed = false;
    let app: { destroy: (removeView?: boolean) => void } | null = null;
    void (async () => {
      try {
        const PIXI = await import("pixi.js");
        if (destroyed || !hostRef.current) return;
        const width = Math.min(360, host.clientWidth || 320);
        const height = 180;
        const application = new PIXI.Application();
        await application.init({ width, height, backgroundAlpha: 0, antialias: true });
        if (destroyed) {
          application.destroy(true);
          return;
        }
        host.innerHTML = "";
        host.appendChild(application.canvas);
        app = application;
        const line = new PIXI.Graphics();
        application.stage.addChild(line);
        const reduce = prefersReducedMotion();
        const start = performance.now();
        const duration = reduce ? 0 : 1400;
        const tick = () => {
          const t = duration === 0 ? 1 : Math.min(1, (performance.now() - start) / duration);
          const current = 1 + (crashPoint - 1) * t;
          line.clear();
          line.moveTo(16, height - 16);
          const steps = 24;
          for (let i = 1; i <= steps; i += 1) {
            const p = i / steps;
            const value = 1 + (current - 1) * p;
            const x = 16 + p * (width - 32);
            const y = height - 16 - ((value - 1) / Math.max(1, crashPoint)) * (height - 36);
            line.lineTo(x, y);
          }
          line.stroke({ width: 3, color: current >= cashoutAt ? 0x34d399 : 0xf43f5e });
          if (t < 1) requestAnimationFrame(tick);
        };
        tick();
      } catch {
        if (!destroyed) setFailed(true);
      }
    })();
    return () => {
      destroyed = true;
      app?.destroy(true);
    };
  }, [crashPoint, cashoutAt, failed]);

  if (crashPoint == null) return <div ref={hostRef} className="mx-auto h-[180px] w-full max-w-[360px]" data-testid="pixi-crash-graph" />;
  if (failed) return <CrashGraphFallback crashPoint={crashPoint} cashoutAt={cashoutAt} />;
  return <div ref={hostRef} className="mx-auto h-[180px] w-full max-w-[360px]" data-testid="pixi-crash-graph" />;
}
