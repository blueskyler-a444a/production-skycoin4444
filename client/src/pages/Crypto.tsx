import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { TRADING_FOOTER_DISCLAIMER, TRADING_LESSONS } from "@shared/trading-center";
import { formatPct, formatUsd } from "@shared/trade-room";
import { HubPage } from "@/components/HubPage";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";

export default function Crypto() {
  const catalog = trpc.tradeRoom.catalog.useQuery(undefined, { refetchInterval: 20000 });
  const quotes = catalog.data?.board.quotes ?? [];
  const groups = [
    { id: "crypto", title: "Crypto" },
    { id: "etf", title: "ETFs & indices" },
    { id: "stock", title: "Stocks" },
    { id: "forex", title: "Forex" },
    { id: "commodity", title: "Commodities" },
  ] as const;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white" data-testid="trading-center">
      <div className="mx-auto max-w-6xl space-y-5 px-3 py-5 pb-36">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">SKY TRADING CENTER</p>
            <FeatureStatusBadge idOrHref="crypto" />
          </div>
          <h1 className="mt-1 text-3xl font-black sm:text-5xl">Crypto hub, paper desk, live board.</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">Simulated trading across crypto, stocks, FX, and commodities. Quotes are labeled with source and delay. No brokerage, custody, or real order execution.</p>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
            This hub shows market information for Bitcoin, Ethereum, TRUMP, DOGE, and SKY444T when a verified provider is connected.
            Skycoin4444 does not operate an exchange. Displaying prices is not an offer to buy, sell, or trade.
          </p>
          <p className="mt-2 text-xs text-slate-400" data-testid="market-data-source">
            Data: CoinMarketCap/CoinGecko when a live quote is available. If no verified source is connected, quotes stay unpublished.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/trade-room" className="rounded-3xl border border-emerald-300/30 bg-emerald-400/10 p-5" data-testid="hub-trade-room">
            <p className="text-xs uppercase tracking-wide text-emerald-200">Trade Room</p>
            <h2 className="mt-1 text-2xl font-black">Open the paper terminal</h2>
            <p className="mt-2 text-sm text-white/60">Charts, indicators, watchlists, Sky Trader voice host, and SIMULATED balances.</p>
          </Link>
          <Link href="/crypto/lessons" className="rounded-3xl border border-white/10 p-5">
            <p className="text-xs uppercase tracking-wide text-white/40">Education</p>
            <h2 className="mt-1 text-2xl font-black">Short lessons</h2>
            <p className="mt-2 text-sm text-white/60">Candles, RSI, MACD, risk, and position sizing, linked to Sky School.</p>
          </Link>
        </div>
        {groups.map((group) => (
          <section key={group.id} className="rounded-3xl border border-white/10 p-3">
            <h2 className="text-sm font-semibold">{group.title}</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              {quotes.filter((quote) => quote.assetClass === group.id || (group.id === "etf" && quote.assetClass === "index")).map((quote) => (
                <Link key={quote.symbol} href={`/trade-room?symbol=${quote.symbol}`} className="rounded-2xl bg-white/5 p-3">
                  <p className="text-xs text-white/45">{quote.symbol}</p>
                  <p className="font-bold">{formatUsd(quote.price)}</p>
                  <p className={`text-xs ${(quote.change24h ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatPct(quote.change24h)}</p>
                  <p className="mt-1 text-[10px] text-white/35">{quote.source} · {quote.delayLabel}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
        <section className="rounded-3xl border border-white/10 p-4">
          <h2 className="text-sm font-semibold">Lessons</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {TRADING_LESSONS.map((lesson) => (
              <Link key={lesson.id} href="/crypto/lessons" className="rounded-2xl bg-white/5 p-3 text-sm">{lesson.title}</Link>
            ))}
          </div>
        </section>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/crypto/wallet" className="rounded-full border border-white/10 px-3 py-2">Wallet preview</Link>
          <Link href="/trading/integrations" className="rounded-full border border-white/10 px-3 py-2">Planned integrations</Link>
          <Link href="/coins/trump" className="rounded-full border border-white/10 px-3 py-2">TRUMP hub</Link>
          <Link href="/coins/doge" className="rounded-full border border-white/10 px-3 py-2">DOGE hub</Link>
          <Link href="/sky-school" className="rounded-full border border-white/10 px-3 py-2">Sky School</Link>
        </div>
        <p className="text-center text-[11px] text-white/40">{catalog.data?.board.attribution}</p>
        <p className="text-center text-[11px] text-amber-100" data-testid="trading-footer-disclaimer">{TRADING_FOOTER_DISCLAIMER}</p>
      </div>
      <HubPage hubId="crypto" />
    </div>
  );
}
