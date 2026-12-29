import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Sparkles, Star, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { DEFAULT_EASTER_EGGS, KIDS_BADGE, type EasterEggKey } from "@shared/sprint80";
import { celebrate } from "@/lib/celebrationFx";
import { FamilyKeepsakeCanvas, downloadKeepsakeImage } from "@/components/FamilyKeepsakeCanvas";
import { markEasterEggFound } from "@/lib/easterEggFound";

export function EasterEggModal({
  eggKey,
  open,
  onClose,
}: {
  eggKey: EasterEggKey | null;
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
  const closeRef = useRef<HTMLButtonElement>(null);
  const stars = useMemo(() => Array.from({ length: 18 }, (_, index) => ({
    id: index,
    left: 6 + ((index * 17) % 88),
    top: 8 + ((index * 23) % 70),
    delay: (index % 6) * 0.18,
  })), []);

  useEffect(() => {
    if (!open || !eggKey) return;
    unlock.mutate({ eggKey });
    markEasterEggFound(eggKey);
    setBurst((value) => value + 1);
    celebrate("keepsake");
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, eggKey]);

  if (!open || !eggKey) return null;
  const data = egg.data && "egg" in egg.data && egg.data.success ? egg.data.egg : null;
  const defaults = DEFAULT_EASTER_EGGS[eggKey];
  const kids = eggKey === "kids";
  const palette = {
    primary: data?.colorPrimary ?? defaults.colorPrimary,
    secondary: data?.colorSecondary ?? defaults.colorSecondary,
    accent: data?.colorAccent ?? defaults.colorAccent,
  };
  const displayName = data?.kidsNames || defaults.kidsNames;
  const title = data?.title ?? (kids ? "Built for My Kids — Always Proud of You" : defaults.title);

  return (
    <div className="fixed inset-0 z-[240] flex items-stretch justify-center bg-black/80 p-0 sm:items-center sm:p-3" data-testid="easter-egg-modal" role="dialog" aria-modal="true" aria-labelledby="easter-egg-title">
      <div
        className="relative flex h-[100dvh] w-full max-w-lg flex-col overflow-y-auto rounded-none border p-4 shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl sm:p-5"
        style={{ borderColor: `${palette.primary}66`, background: "#07090d" }}
        data-testid={`easter-egg-${eggKey}`}
      >
        <button ref={closeRef} type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full border border-white/10 p-2 text-white/60" aria-label="Close Easter egg">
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
        </div>
        <p className="font-mono text-[10px] tracking-[0.28em]" style={{ color: palette.accent }}>
          {eggKey === "kids" ? "FAMILY STARLIGHT" : eggKey === "kaylee" ? "AURORA KEEPSAKE" : eggKey === "summer" ? "SUNSHINE AND SKY" : eggKey === "alexis" ? "GARDEN OF STARS" : "MOONLIT LULLABY"}
        </p>
        <div className="relative mt-3">
          <FamilyKeepsakeCanvas eggKey={eggKey} palette={palette} displayName={displayName} />
        </div>
        <h2 id="easter-egg-title" className="mt-3 text-2xl font-black text-white">{title}</h2>
        {displayName ? <p className="mt-2 font-mono text-xs" style={{ color: palette.primary }}>{displayName}</p> : null}
        <p className="mt-3 text-sm leading-6 text-zinc-200">{data?.dedication ?? (egg.isError ? "This keepsake could not load." : defaults.dedication)}</p>
        {data?.customNotes ? <p className="mt-2 text-xs text-zinc-400">{data.customNotes}</p> : <p className="mt-2 text-xs text-zinc-400">{defaults.customNotes}</p>}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs" style={{ borderColor: `${palette.primary}55`, color: palette.accent }}>
          <Sparkles className="h-3.5 w-3.5" />
          {data?.badgeLabel ?? defaults.badgeLabel ?? KIDS_BADGE}
        </div>
        <p className="mt-3 inline-flex rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-white/45" data-testid="easter-found-badge">Found it</p>
        {!kids && eggKey === "kaylee" && (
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
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            data-testid="easter-save-image"
            onClick={() => downloadKeepsakeImage(eggKey, palette, displayName, title)}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Save as image
          </Button>
        </div>
        <p className="mt-4 text-[11px] text-zinc-500">This keepsake never shows personal contact details, surnames, ages, schools, locations, or photos.</p>
      </div>
    </div>
  );
}
