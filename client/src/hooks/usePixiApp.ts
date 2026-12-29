import { useEffect, useRef } from "react";
import "pixi.js/unsafe-eval";
import { Application } from "pixi.js";

export function usePixiApp(width: number, height: number, background = 0x07090d) {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const app = new Application();
    (async () => {
      await app.init({
        width,
        height,
        background,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      });
      if (cancelled) {
        app.destroy(true);
        return;
      }
      host.replaceChildren(app.canvas);
      host.style.width = "100%";
      app.canvas.style.width = "100%";
      app.canvas.style.height = "auto";
      app.canvas.style.maxWidth = "100%";
      app.canvas.style.display = "block";
      app.canvas.style.touchAction = "none";
      app.canvas.setAttribute("data-testid", "pixi-canvas");
      appRef.current = app;
    })();
    return () => {
      cancelled = true;
      appRef.current = null;
      try {
        app.destroy(true);
      } catch {
        /* already destroyed */
      }
      host.replaceChildren();
    };
  }, [width, height, background]);

  return { hostRef, appRef };
}
