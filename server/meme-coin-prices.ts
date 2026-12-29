import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import {
  MEME_COIN_DISCLAIMER,
  MEME_COINS,
  SKY444T_TICKER_LABEL,
  type MemeCoinId,
} from "@shared/meme-coins";

export type ChartRange = "1" | "7" | "30";

export type MemeTickerQuote = {
  id: MemeCoinId;
  symbol: string;
  name: string;
  priceUsd: number | null;
  change24h: number | null;
  sparkline: number[];
  href: string;
  label?: string;
  modeled?: boolean;
};

export type MemeCoinSnapshot = {
  id: MemeCoinId;
  symbol: string;
  name: string;
  priceUsd: number | null;
  change24h: number | null;
  sparkline: number[];
  chart: Array<{ t: number; price: number }>;
  range: ChartRange;
  href: string;
  source: string;
  attribution: string;
  stale: boolean;
  label?: string;
  disclaimer: string;
};

type CacheEntry<T> = { data: T; fetchedAt: number; stale: boolean };

const TICKER_TTL_MS = 60_000;
const CHART_TTL_MS = 120_000;
const ATTRIBUTION = "Market data from CoinGecko. Prices are informational only.";

let tickerCache: CacheEntry<MemeTickerQuote[]> | null = null;
const chartCache = new Map<string, CacheEntry<Array<{ t: number; price: number }>>>();
let fetchImpl: typeof fetch = fetch;

export function setMemePriceFetch(next: typeof fetch) {
  fetchImpl = next;
}

export function resetMemePriceCache() {
  tickerCache = null;
  chartCache.clear();
}

function sky444tQuote(): MemeTickerQuote {
  return {
    id: "sky444t",
    symbol: "SKY444T",
    name: "SKY444T",
    priceUsd: SKY444T_TOKEN.utilityCreditUsd,
    change24h: 0,
    sparkline: [SKY444T_TOKEN.utilityCreditUsd, SKY444T_TOKEN.utilityCreditUsd],
    href: "/token",
    label: SKY444T_TICKER_LABEL,
    modeled: true,
  };
}

async function geckoJson(url: string) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 429) {
    const error = new Error("CoinGecko rate limited");
    (error as Error & { status?: number }).status = 429;
    throw error;
  }
  if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
  return response.json();
}

async function fetchTickerFromGecko(): Promise<MemeTickerQuote[]> {
  const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=dogecoin,official-trump&sparkline=true&price_change_percentage=24h";
  const rows = await geckoJson(url) as Array<{
    id: string;
    current_price: number;
    price_change_percentage_24h: number;
    sparkline_in_7d?: { price?: number[] };
  }>;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const doge = byId.get("dogecoin");
  const trump = byId.get("official-trump");
  return [
    {
      id: "doge",
      symbol: "DOGE",
      name: "Dogecoin",
      priceUsd: doge?.current_price ?? null,
      change24h: doge?.price_change_percentage_24h ?? null,
      sparkline: (doge?.sparkline_in_7d?.price ?? []).slice(-24),
      href: MEME_COINS.doge.href,
    },
    {
      id: "trump",
      symbol: "TRUMP",
      name: "TRUMP",
      priceUsd: trump?.current_price ?? null,
      change24h: trump?.price_change_percentage_24h ?? null,
      sparkline: (trump?.sparkline_in_7d?.price ?? []).slice(-24),
      href: MEME_COINS.trump.href,
    },
    sky444tQuote(),
  ];
}

export async function getMemeTicker(now = Date.now()): Promise<{
  quotes: MemeTickerQuote[];
  attribution: string;
  disclaimer: string;
  stale: boolean;
  cached: boolean;
}> {
  if (tickerCache && now - tickerCache.fetchedAt < TICKER_TTL_MS) {
    return {
      quotes: tickerCache.data,
      attribution: ATTRIBUTION,
      disclaimer: MEME_COIN_DISCLAIMER,
      stale: tickerCache.stale,
      cached: true,
    };
  }
  try {
    const quotes = await fetchTickerFromGecko();
    tickerCache = { data: quotes, fetchedAt: now, stale: false };
    return { quotes, attribution: ATTRIBUTION, disclaimer: MEME_COIN_DISCLAIMER, stale: false, cached: false };
  } catch {
    if (tickerCache) {
      tickerCache = { ...tickerCache, stale: true };
      return {
        quotes: tickerCache.data,
        attribution: ATTRIBUTION,
        disclaimer: MEME_COIN_DISCLAIMER,
        stale: true,
        cached: true,
      };
    }
    return {
      quotes: [
        { id: "doge", symbol: "DOGE", name: "Dogecoin", priceUsd: null, change24h: null, sparkline: [], href: "/coins/doge" },
        { id: "trump", symbol: "TRUMP", name: "TRUMP", priceUsd: null, change24h: null, sparkline: [], href: "/coins/trump" },
        sky444tQuote(),
      ],
      attribution: ATTRIBUTION,
      disclaimer: MEME_COIN_DISCLAIMER,
      stale: true,
      cached: false,
    };
  }
}

async function fetchChart(coin: "doge" | "trump", range: ChartRange): Promise<Array<{ t: number; price: number }>> {
  const geckoId = MEME_COINS[coin].geckoId;
  const url = `https://api.coingecko.com/api/v3/coins/${geckoId}/market_chart?vs_currency=usd&days=${range}`;
  const data = await geckoJson(url) as { prices?: Array<[number, number]> };
  return (data.prices ?? []).map(([t, price]) => ({ t, price }));
}

export async function getMemeCoinSnapshot(coin: MemeCoinId, range: ChartRange = "1", now = Date.now()): Promise<MemeCoinSnapshot> {
  const ticker = await getMemeTicker(now);
  const quote = ticker.quotes.find((row) => row.id === coin) ?? sky444tQuote();
  if (coin === "sky444t") {
    return {
      ...quote,
      chart: quote.sparkline.map((price, index) => ({ t: now - (quote.sparkline.length - index) * 60_000, price })),
      range,
      source: "modeled-utility-credit",
      attribution: "SKY444T is shown as a modeled $0.44 in-app utility credit, not a live market quote.",
      stale: false,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  }
  const cacheKey = `${coin}:${range}`;
  const cached = chartCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < CHART_TTL_MS) {
    return {
      ...quote,
      chart: cached.data,
      range,
      source: "coingecko",
      attribution: ATTRIBUTION,
      stale: ticker.stale || cached.stale,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  }
  try {
    const chart = await fetchChart(coin, range);
    chartCache.set(cacheKey, { data: chart, fetchedAt: now, stale: false });
    return {
      ...quote,
      chart,
      range,
      source: "coingecko",
      attribution: ATTRIBUTION,
      stale: ticker.stale,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  } catch {
    if (cached) {
      chartCache.set(cacheKey, { ...cached, stale: true });
      return {
        ...quote,
        chart: cached.data,
        range,
        source: "coingecko",
        attribution: ATTRIBUTION,
        stale: true,
        disclaimer: MEME_COIN_DISCLAIMER,
      };
    }
    return {
      ...quote,
      chart: quote.sparkline.map((price, index) => ({ t: now - (quote.sparkline.length - index) * 60_000, price })),
      range,
      source: "coingecko",
      attribution: ATTRIBUTION,
      stale: true,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  }
}

export async function getLiveMemeUsdPrice(coin: "doge" | "trump"): Promise<number | null> {
  const ticker = await getMemeTicker();
  return ticker.quotes.find((row) => row.id === coin)?.priceUsd ?? null;
}
