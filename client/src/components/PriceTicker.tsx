export function PriceTicker() {
  return (
    <div
      className="w-full border-b border-white/5 bg-[#080b12]/80"
      role="status"
    >
      <div className="mx-auto flex max-w-screen-xl items-center justify-center gap-2 px-3 py-1 text-center text-[11px] leading-snug text-slate-400">
        <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500 sm:inline-block" />
        <span>Data: CoinMarketCap/CoinGecko. Market data unavailable — no verified price source is connected. Skycoin4444 does not operate an exchange. Displayed values are not live quotes.</span>
      </div>
    </div>
  );
}
