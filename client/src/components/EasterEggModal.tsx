import { useEffect, useMemo, useState } from "react";
import { Sparkles, Star, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { KIDS_BADGE } from "@shared/sprint80";

type EggKey = "kids" | "kaylee";

export function EasterEggModal({
  eggKey,
  open,
  onClose,
}: {
  eggKey: EggKey | null;
  open: boolean;
  onClose: () => void;
}) {
  const { isAuthenticated } = useAuth();
  const egg = trpc.easterEggs.get.useQuery({ eggKey: eggKey ?? "kids" }, { enabled: open && Boolean(eggKey) });
  const unlock = trpc.easterEggs.unlock.useMutation();
  const karma = trpc.easterEggs.goodKarma.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.message);
    },
  });
  const [burst, setBurst] = useState(0);
  const stars = useMemo(() => Array.from({ length: 18 }, (_, index) => ({
    id: index,
    left: 6 + ((index * 17) % 88),
    top: 8 + ((index * 23) % 70),
    delay: (index % 6) * 0.18,
  })), []);

  useEffect(() => {
    if (!open || !eggKey) return;
    unlock.mutate({ eggKey });
    setBurst((value) => value + 1);
  }, [open, eggKey]);

  if (!open || !eggKey) return null;
  const data = egg.data && "egg" in egg.data && egg.data.success ? egg.data.egg : null;
  const kids = eggKey === "kids";

  return (
    <div className="fixed inset-0 z-[240] flex items-end justify-center bg-black/75 p-3 sm:items-center" data-testid="easter-egg-modal" role="dialog" aria-modal="true">
      <div className={`relative w-full max-w-lg overflow-hidden rounded-3xl border p-5 shadow-2xl ${kids ? "border-amber-300/40 bg-[#120c08]" : "border-cyan-300/30 bg-[#07141c]"}`}>
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full border border-white/10 p-1 text-white/60" aria-label="Close Easter egg">
          <X className="h-4 w-4" />
        </button>
        <div className="pointer-events-none absolute inset-0">
          {stars.map((star) => (
            <button
              key={`${burst}-${star.id}`}
              type="button"
              className="pointer-events-auto absolute text-amber-200/80"
              style={{ left: `${star.left}%`, top: `${star.top}%`, animation: `sprint80-shoot 2.8s ${star.delay}s infinite` }}
              onClick={() => setBurst((value) => value + 1)}
              aria-label="Shooting star"
            >
              <Star className="h-3 w-3 fill-current" />
            </button>
          ))}
          {Array.from({ length: 16 }).map((_, index) => (
            <span
              key={`confetti-${burst}-${index}`}
              className="absolute h-2 w-2 rounded-full"
              style={{
                left: `${8 + index * 5.5}%`,
                top: "-8px",
                background: kids ? (index % 2 ? "#f59e0b" : "#00ff9d") : (index % 2 ? "#67e8f9" : "#c4b5fd"),
                animation: `sprint80-confetti 1.8s ${index * 0.05}s ease-out`,
              }}
            />
          ))}
        </div>
        <p className="font-mono text-[10px] tracking-[0.28em] text-[#00ff9d]">{kids ? "FAMILY STARLIGHT" : "AURORA KEEPSAKE"}</p>
        <h2 className="mt-2 text-2xl font-black text-white">{data?.title ?? (kids ? "Built for My Kids — Always Proud of You" : "For Kaylee — Gratitude, Growth & Good Memories")}</h2>
        {data?.kidsNames ? <p className="mt-2 font-mono text-xs text-amber-200">{data.kidsNames}</p> : null}
        <p className="mt-3 text-sm leading-6 text-zinc-200">{data?.dedication ?? (egg.isError ? "This keepsake could not load." : "Opening the hidden constellation…")}</p>
        {data?.customNotes ? <p className="mt-2 text-xs text-zinc-400">{data.customNotes}</p> : null}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs text-amber-100">
          <Sparkles className="h-3.5 w-3.5" />
          {data?.badgeLabel ?? KIDS_BADGE}
        </div>
        {!kids && (
          <div className="mt-4">
            <Button
              size="sm"
              disabled={!isAuthenticated || karma.isPending}
              onClick={() => karma.mutate({ amount: 5 })}
              data-testid="kaylee-good-karma"
            >
              Send Good Karma to Charity
            </Button>
            {!isAuthenticated && <p className="mt-2 text-xs text-zinc-400">Sign in with PGP to send a sandbox charity spark.</p>}
          </div>
        )}
        <p className="mt-4 text-[11px] text-zinc-500">This keepsake never shows personal contact details.</p>
      </div>
    </div>
  );
}
