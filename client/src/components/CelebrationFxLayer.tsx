import { useEffect, useState } from "react";
import { CELEBRATION_EVENT, prefersReducedMotion, type CelebrationKind } from "@/lib/celebrationFx";

const LABELS: Record<CelebrationKind, string> = {
  tip: "Tip landed",
  wheel: "Wheel settled",
  "arcade-win": "Arcade win",
  "boss-unlock": "Boss goal unlocked",
  "dating-match": "It's a match",
  "charity-goal": "Community goal unlocked",
  keepsake: "Keepsake opened",
};

export function CelebrationFxLayer() {
  const [flash, setFlash] = useState<{ id: number; kind: CelebrationKind } | null>(null);

  useEffect(() => {
    const onCelebrate = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: CelebrationKind }>).detail?.kind;
      if (!kind) return;
      setFlash({ id: Date.now(), kind });
    };
    window.addEventListener(CELEBRATION_EVENT, onCelebrate);
    return () => window.removeEventListener(CELEBRATION_EVENT, onCelebrate);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), prefersReducedMotion() ? 700 : 1100);
    return () => window.clearTimeout(timer);
  }, [flash]);

  if (!flash) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex justify-center px-3"
      data-testid="celebration-fx-layer"
      aria-live="polite"
    >
      <p className={`rounded-full border border-[#00ff9d]/40 bg-[#07090d]/92 px-3 py-1.5 font-mono text-[11px] text-[#00ff9d] shadow-lg ${prefersReducedMotion() ? "" : "celebration-flash"}`}>
        {LABELS[flash.kind]}
      </p>
    </div>
  );
}
