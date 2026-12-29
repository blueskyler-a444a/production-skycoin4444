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
      const width = Math.min(340, host.clientWidth || 300);
      const height = 280;
      const engine = Matter.Engine.create({ gravity: { x: 0, y: 1 } });
      const render = Matter.Render.create({
        element: host,
        engine,
        options: { width, height, wireframes: false, background: "transparent" },
      });
      const walls = [
        Matter.Bodies.rectangle(width / 2, height + 10, width, 20, { isStatic: true }),
        Matter.Bodies.rectangle(-10, height / 2, 20, height, { isStatic: true }),
        Matter.Bodies.rectangle(width + 10, height / 2, 20, height, { isStatic: true }),
      ];
      const pegs = [];
      for (let row = 0; row < 8; row += 1) {
        for (let col = 0; col <= row; col += 1) {
          pegs.push(Matter.Bodies.circle(width / 2 + (col - row / 2) * 28, 36 + row * 26, 4, { isStatic: true, render: { fillStyle: "#67e8f9" } }));
        }
      }
      const ball = Matter.Bodies.circle(width / 2, 12, 7, { restitution: 0.4, render: { fillStyle: "#fbbf24" } });
      Matter.Composite.add(engine.world, [...walls, ...pegs, ball]);
      const runner = Matter.Runner.create();
      if (!prefersReducedMotion()) {
        Matter.Render.run(render);
        Matter.Runner.run(runner, engine);
      } else {
        Matter.Render.world(render);
      }
      const steps = path ?? [];
      let row = 0;
      const nudge = window.setInterval(() => {
        if (row >= steps.length) return;
        const step = steps[row];
        const right = step === 1 || step === "R";
        Matter.Body.applyForce(ball, ball.position, { x: right ? 0.002 : -0.002, y: 0 });
        row += 1;
      }, 80);
      cleanup = () => {
        window.clearInterval(nudge);
        Matter.Render.stop(render);
        Matter.Runner.stop(runner);
        Matter.Engine.clear(engine);
        render.canvas.remove();
        render.textures = {};
      };
    })();
    return () => {
      stop = true;
      cleanup();
    };
  }, [path, bucket]);

  return (
    <div data-testid="matter-plinko-board">
      <div ref={hostRef} className="mx-auto min-h-[280px] w-full max-w-[340px]" />
      {bucket != null ? <p className="text-center text-xs text-white/50">Bucket {bucket}</p> : null}
    </div>
  );
}
