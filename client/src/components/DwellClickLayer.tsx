import { useEffect, useRef, useState } from "react";
import { useVoiceAccessibility } from "@/contexts/VoiceAccessibilityContext";

const CLICKABLE = "a, button, [role='button'], input, select, textarea, [data-hawking-target]";

export function DwellClickLayer() {
  const a11y = useVoiceAccessibility();
  const [ring, setRing] = useState<{ x: number; y: number; progress: number } | null>(null);
  const hoverRef = useRef<{ el: HTMLElement; started: number } | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!a11y.trackEyes) {
      setRing(null);
      hoverRef.current = null;
      return;
    }

    const onMove = (event: PointerEvent) => {
      const node = (event.target as HTMLElement | null)?.closest?.(CLICKABLE) as HTMLElement | null;
      if (!node) {
        hoverRef.current = null;
        setRing(null);
        return;
      }
      if (!hoverRef.current || hoverRef.current.el !== node) {
        hoverRef.current = { el: node, started: performance.now() };
      }
      setRing({ x: event.clientX, y: event.clientY, progress: 0 });
    };

    const tick = () => {
      const hover = hoverRef.current;
      if (hover) {
        const progress = Math.min(1, (performance.now() - hover.started) / a11y.dwellMs);
        setRing((prev) => (prev ? { ...prev, progress } : prev));
        if (progress >= 1) {
          hover.el.click();
          hoverRef.current = { el: hover.el, started: performance.now() + 400 };
        }
      }
      frameRef.current = window.requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(frameRef.current);
    };
  }, [a11y.trackEyes, a11y.dwellMs]);

  if (!a11y.trackEyes || !ring) return null;
  const radius = 16;
  const circ = 2 * Math.PI * radius;
  return (
    <svg
      className="pointer-events-none fixed z-[80]"
      style={{ left: ring.x - 20, top: ring.y - 20, width: 40, height: 40 }}
      data-testid="dwell-progress-ring"
    >
      <circle cx="20" cy="20" r={radius} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke="#00ff9d"
        strokeWidth="3"
        strokeDasharray={`${circ}`}
        strokeDashoffset={`${circ * (1 - ring.progress)}`}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}
