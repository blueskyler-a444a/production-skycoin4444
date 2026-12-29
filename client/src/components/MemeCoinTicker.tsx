import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { MEME_COINS, formatMemeChange, formatMemeUsd } from "@shared/meme-coins";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";

function Sparkline({ values, up }: { values: number[]; up: boolean }) {
  if (values.length < 2) return <span className="inline-block h-6 w-16" />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 64;
    const y = 22 - ((value - min) / span) * 18;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden="true">
      <polyline fill="none" stroke={up ? "#34d399" : "#fb7185"} strokeWidth="1.6" points={points} />
    </svg>
  );
}

export function MemeCoinTicker() {
  const ticker = trpc.memeCoins.ticker.useQuery(undefined, { refetchInterval: 30_000 });
  const quotes = ticker.data?.quotes ?? [];
  return (
    <section className="border-y border-white/10 bg-black/40" data-testid="meme-coin-ticker">
      <div className="container mx-auto flex flex-col gap-2 px-4 py-3">
        <div className="flex gap-3 overflow-x-auto pb-1">
          {quotes.map((quote) => {
            const up = (quote.change24h ?? 0) >= 0;
            return (
              <Link key={quote.id} href={quote.href} className="flex min-w-[210px] items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-amber-200">{quote.symbol}</p>
                  <p className="font-mono text-sm text-white">{formatMemeUsd(quote.priceUsd)}</p>
                  <p className={`font-mono text-[11px] ${up ? "text-emerald-300" : "text-rose-300"}`}>{formatMemeChange(quote.change24h)}</p>
                  {quote.label ? <p className="text-[10px] text-cyan-200">{quote.label}</p> : null}
                </div>
                <Sparkline values={quote.sparkline} up={up} />
              </Link>
            );
          })}
        </div>
        <p className="text-[11px] text-zinc-500">{ticker.data?.attribution ?? "Market data from CoinMarketCap, with CoinGecko fallback."}</p>
        <p className="flex flex-wrap gap-3 text-[11px]">
          <a href={MEME_COINS.doge.cmcUrl} target="_blank" rel="noreferrer" className="text-cyan-300 underline">View on CoinMarketCap · DOGE</a>
          <a href={MEME_COINS.trump.cmcUrl} target="_blank" rel="noreferrer" className="text-cyan-300 underline">View on CoinMarketCap · TRUMP</a>
        </p>
        <MemeCoinDisclaimer compact />
      </div>
    </section>
  );
}
