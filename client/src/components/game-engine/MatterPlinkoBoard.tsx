import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/guestPlay";

export function MatterPlinkoBoard({ path, bucket }: { path?: Array<0 | 1 | "L" | "R">; bucket?: number | null }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let stop = false;
    let cleanup = () => undefined;
    void (async () => {
      const Matter = await import("matter-js");
      if (stop || !hostRef.current) return;
      host.innerHTML = "";
      const rows = Math.max(8, path?.length || 8);
      const width = Math.min(360, Math.max(280, host.clientWidth || 320));
      const height = 80 + rows * 22;
      const engine = Matter.Engine.create({ gravity: { x: 0, y: 0.9 } });
      const render = Matter.Render.create({
        element: host,
        engine,
        options: { width, height, wireframes: false, background: "transparent" },
      });
      const walls = [
        Matter.Bodies.rectangle(width / 2, height + 18, width, 36, { isStatic: true, render: { fillStyle: "#111827" } }),
        Matter.Bodies.rectangle(-12, height / 2, 24, height, { isStatic: true }),
        Matter.Bodies.rectangle(width + 12, height / 2, 24, height, { isStatic: true }),
      ];
      const pegs = [];
      const gap = Math.max(16, Math.min(28, (width - 36) / (rows + 1)));
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col <= row; col += 1) {
          pegs.push(Matter.Bodies.circle(width / 2 + (col - row / 2) * gap, 36 + row * 20, 4, { isStatic: true, render: { fillStyle: "#67e8f9" } }));
        }
      }
      const ball = Matter.Bodies.circle(width / 2, 16, 8, { restitution: 0.35, friction: 0.02, render: { fillStyle: "#fbbf24" } });
      Matter.Composite.add(engine.world, [...walls, ...pegs, ball]);
      const runner = Matter.Runner.create();
      Matter.Render.run(render);
      if (!prefersReducedMotion()) Matter.Runner.run(runner, engine);

      const steps = path ?? [];
      let rights = 0;
      const waypoints = [{ x: width / 2, y: 16 }];
      steps.forEach((step, index) => {
        if (step === 1 || step === "R") rights += 1;
        const row = index + 1;
        waypoints.push({
          x: width / 2 + (rights - row / 2) * gap,
          y: 36 + index * 20 + 12,
        });
      });
      const bucketCount = steps.length + 1;
      const landing = bucket ?? rights;
      waypoints.push({
        x: width / 2 + (landing - (bucketCount - 1) / 2) * gap,
        y: height - 24,
      });

      let frame = 0;
      const started = performance.now();
      const duration = prefersReducedMotion() ? 0 : 1800;
      const tick = () => {
        if (stop) return;
        const t = duration === 0 ? 1 : Math.min(1, (performance.now() - started) / duration);
        const scaled = t * (waypoints.length - 1);
        const index = Math.min(waypoints.length - 2, Math.floor(scaled));
        const local = scaled - index;
        const from = waypoints[index]!;
        const to = waypoints[index + 1] ?? from;
        Matter.Body.setPosition(ball, {
          x: from.x + (to.x - from.x) * local,
          y: from.y + (to.y - from.y) * local,
        });
        Matter.Body.setVelocity(ball, { x: 0, y: 0 });
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      tick();

      cleanup = () => {
        cancelAnimationFrame(frame);
        Matter.Render.stop(render);
        Matter.Runner.stop(runner);
        Matter.Engine.clear(engine);
        render.canvas.remove();
        host.innerHTML = "";
      };
    })();
    return () => {
      stop = true;
      cleanup();
    };
  }, [path, bucket]);

  const buckets = (path?.length ?? 8) + 1;
  return (
    <div data-testid="matter-plinko-board">
      <div ref={hostRef} className="mx-auto min-h-[280px] w-full max-w-[360px]" />
      <div className="mx-auto mt-1 grid max-w-[360px] gap-1" style={{ gridTemplateColumns: `repeat(${buckets}, minmax(0, 1fr))` }}>
        {Array.from({ length: buckets }, (_, index) => (
          <div key={index} className={`rounded-md px-0.5 py-1 text-center text-[10px] ${bucket === index ? "bg-amber-300 text-black" : "bg-white/10 text-white/70"}`}>
            {index}
          </div>
        ))}
      </div>
      {bucket != null ? <p className="mt-1 text-center text-xs text-white/50">Bucket {bucket}</p> : null}
    </div>
  );
}
