import { Link } from "wouter";
import { HubPage } from "@/components/HubPage";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";

export default function Crypto() {
  return (
    <div>
      <div className="container mx-auto max-w-5xl px-4 pt-8" data-testid="crypto-hub">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-black text-white">Crypto center</h1>
          <FeatureStatusBadge idOrHref="crypto" />
        </div>
        <p className="mb-3 max-w-3xl text-sm leading-6 text-slate-300">
          This hub shows market information for Bitcoin, Ethereum, TRUMP, DOGE, and SKY444T when a verified provider is connected.
          Skycoin4444 does not operate an exchange. Displaying prices is not an offer to buy, sell, or trade.
        </p>
        <p className="mb-4 text-xs text-slate-400" data-testid="market-data-source">
          Data: CoinMarketCap/CoinGecko when a live quote is available. If no verified source is connected, quotes stay unpublished.
        </p>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {["BTC", "ETH", "TRUMP", "DOGE"].map((symbol) => (
            <article key={symbol} className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="font-mono text-sm text-cyan-200">{symbol}</p>
              <p className="mt-2 text-lg font-semibold text-white">Quote unavailable</p>
              <p className="text-xs text-slate-500">No live price is shown without a verified provider.</p>
            </article>
          ))}
        </div>
        <div className="mb-4 flex flex-wrap gap-3 text-sm">
          <Link href="/trading" className="text-cyan-300 underline">Tickers</Link>
          <Link href="/coins/trump" className="text-cyan-300 underline">TRUMP hub</Link>
          <Link href="/coins/doge" className="text-cyan-300 underline">DOGE hub</Link>
          <Link href="/day-trade" className="text-cyan-300 underline">Trade room</Link>
          <Link href="/wallet" className="text-cyan-300 underline">Wallet</Link>
        </div>
      </div>
      <HubPage hubId="crypto" />
    </div>
  );
}
