import { MEME_COIN_DISCLAIMER } from "@shared/meme-coins";

export function MemeCoinDisclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`rounded-xl border border-amber-400/20 bg-amber-400/5 text-amber-100/90 ${compact ? "px-3 py-2 text-[11px] leading-4" : "p-3 text-xs leading-5"}`} data-testid="meme-coin-disclaimer">
      {MEME_COIN_DISCLAIMER}
    </p>
  );
}
