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
  cmcId?: number | null;
  cmcUrl?: string | null;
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
  cmcId?: number | null;
  cmcUrl?: string | null;
  label?: string;
  disclaimer: string;
};

type CacheEntry<T> = { data: T; fetchedAt: number; stale: boolean };
type TickerCache = CacheEntry<MemeTickerQuote[]> & { attribution: string; source: string };

const TICKER_TTL_MS = 60_000;
const CHART_TTL_MS = 120_000;
const CMC_ATTRIBUTION = "Market data from CoinMarketCap. Prices are informational only.";
const GECKO_ATTRIBUTION = "Market data from CoinGecko. Prices are informational only.";
const CMC_RANGE: Record<ChartRange, string> = { "1": "1D", "7": "7D", "30": "1M" };

let tickerCache: TickerCache | null = null;
const chartCache = new Map<string, CacheEntry<Array<{ t: number; price: number }>> & { source: string; attribution: string }>();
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
    cmcId: null,
    cmcUrl: null,
    label: SKY444T_TICKER_LABEL,
    modeled: true,
  };
}

function cmcApiKey() {
  return process.env.COINMARKETCAP_API_KEY?.trim() || "";
}

async function readJson(url: string, headers: Record<string, string> = { Accept: "application/json" }) {
  const response = await fetchImpl(url, {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 429) {
    const error = new Error("Market data rate limited");
    (error as Error & { status?: number }).status = 429;
    throw error;
  }
  if (!response.ok) throw new Error(`Market data HTTP ${response.status}`);
  return response.json();
}

function cmcQuoteFields(row: {
  quote?: { USD?: { price?: number; percent_change_24h?: number } } | Array<{ symbol?: string; price?: number; percent_change_24h?: number }>;
}) {
  if (Array.isArray(row.quote)) {
    const usd = row.quote.find((item) => item.symbol === "USD") ?? row.quote[0];
    return { priceUsd: usd?.price ?? null, change24h: usd?.percent_change_24h ?? null };
  }
  return {
    priceUsd: row.quote?.USD?.price ?? null,
    change24h: row.quote?.USD?.percent_change_24h ?? null,
  };
}

async function fetchTickerFromCmc(): Promise<MemeTickerQuote[]> {
  const ids = `${MEME_COINS.doge.cmcId},${MEME_COINS.trump.cmcId}`;
  const key = cmcApiKey();
  const url = key
    ? `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?id=${ids}&convert=USD`
    : `https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/quotes/latest?id=${ids}&convert=USD`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key) headers["X-CMC_PRO_API_KEY"] = key;
  const payload = await readJson(url, headers) as {
    data?: Record<string, { id?: number; quote?: { USD?: { price?: number; percent_change_24h?: number } } }> | Array<{
      id?: number;
      quote?: Array<{ symbol?: string; price?: number; percent_change_24h?: number }>;
    }>;
  };
  const rows = Array.isArray(payload.data)
    ? payload.data
    : Object.values(payload.data ?? {});
  const byId = new Map(rows.map((row) => [Number(row.id), row]));
  const doge = byId.get(MEME_COINS.doge.cmcId);
  const trump = byId.get(MEME_COINS.trump.cmcId);
  if (!doge && !trump) throw new Error("CoinMarketCap returned no DOGE or TRUMP quotes");
  const dogeFields = doge ? cmcQuoteFields(doge) : { priceUsd: null, change24h: null };
  const trumpFields = trump ? cmcQuoteFields(trump) : { priceUsd: null, change24h: null };
  const [dogeSpark, trumpSpark] = await Promise.all([
    fetchChartFromCmc("doge", "1").catch(() => [] as Array<{ t: number; price: number }>),
    fetchChartFromCmc("trump", "1").catch(() => [] as Array<{ t: number; price: number }>),
  ]);
  return [
    {
      id: "doge",
      symbol: "DOGE",
      name: "Dogecoin",
      priceUsd: dogeFields.priceUsd,
      change24h: dogeFields.change24h,
      sparkline: dogeSpark.map((point) => point.price).slice(-24),
      href: MEME_COINS.doge.href,
      cmcId: MEME_COINS.doge.cmcId,
      cmcUrl: MEME_COINS.doge.cmcUrl,
    },
    {
      id: "trump",
      symbol: "TRUMP",
      name: "TRUMP",
      priceUsd: trumpFields.priceUsd,
      change24h: trumpFields.change24h,
      sparkline: trumpSpark.map((point) => point.price).slice(-24),
      href: MEME_COINS.trump.href,
      cmcId: MEME_COINS.trump.cmcId,
      cmcUrl: MEME_COINS.trump.cmcUrl,
    },
    sky444tQuote(),
  ];
}

async function fetchTickerFromGecko(): Promise<MemeTickerQuote[]> {
  const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=dogecoin,official-trump&sparkline=true&price_change_percentage=24h";
  const rows = await readJson(url) as Array<{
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
      cmcId: MEME_COINS.doge.cmcId,
      cmcUrl: MEME_COINS.doge.cmcUrl,
    },
    {
      id: "trump",
      symbol: "TRUMP",
      name: "TRUMP",
      priceUsd: trump?.current_price ?? null,
      change24h: trump?.price_change_percentage_24h ?? null,
      sparkline: (trump?.sparkline_in_7d?.price ?? []).slice(-24),
      href: MEME_COINS.trump.href,
      cmcId: MEME_COINS.trump.cmcId,
      cmcUrl: MEME_COINS.trump.cmcUrl,
    },
    sky444tQuote(),
  ];
}

async function fetchTickerQuotes(): Promise<{ quotes: MemeTickerQuote[]; attribution: string; source: string }> {
  try {
    return { quotes: await fetchTickerFromCmc(), attribution: CMC_ATTRIBUTION, source: "coinmarketcap" };
  } catch {
    return { quotes: await fetchTickerFromGecko(), attribution: GECKO_ATTRIBUTION, source: "coingecko" };
  }
}

export async function getMemeTicker(now = Date.now()): Promise<{
  quotes: MemeTickerQuote[];
  attribution: string;
  disclaimer: string;
  stale: boolean;
  cached: boolean;
  source: string;
}> {
  if (tickerCache && now - tickerCache.fetchedAt < TICKER_TTL_MS) {
    return {
      quotes: tickerCache.data,
      attribution: tickerCache.attribution,
      disclaimer: MEME_COIN_DISCLAIMER,
      stale: tickerCache.stale,
      cached: true,
      source: tickerCache.source,
    };
  }
  try {
    const next = await fetchTickerQuotes();
    tickerCache = { data: next.quotes, fetchedAt: now, stale: false, attribution: next.attribution, source: next.source };
    return { quotes: next.quotes, attribution: next.attribution, disclaimer: MEME_COIN_DISCLAIMER, stale: false, cached: false, source: next.source };
  } catch {
    if (tickerCache) {
      tickerCache = { ...tickerCache, stale: true };
      return {
        quotes: tickerCache.data,
        attribution: tickerCache.attribution,
        disclaimer: MEME_COIN_DISCLAIMER,
        stale: true,
        cached: true,
        source: tickerCache.source,
      };
    }
    return {
      quotes: [
        { id: "doge", symbol: "DOGE", name: "Dogecoin", priceUsd: null, change24h: null, sparkline: [], href: "/coins/doge", cmcId: MEME_COINS.doge.cmcId, cmcUrl: MEME_COINS.doge.cmcUrl },
        { id: "trump", symbol: "TRUMP", name: "TRUMP", priceUsd: null, change24h: null, sparkline: [], href: "/coins/trump", cmcId: MEME_COINS.trump.cmcId, cmcUrl: MEME_COINS.trump.cmcUrl },
        sky444tQuote(),
      ],
      attribution: CMC_ATTRIBUTION,
      disclaimer: MEME_COIN_DISCLAIMER,
      stale: true,
      cached: false,
      source: "coinmarketcap",
    };
  }
}

async function fetchChartFromCmc(coin: "doge" | "trump", range: ChartRange): Promise<Array<{ t: number; price: number }>> {
  const cmcId = MEME_COINS[coin].cmcId;
  const url = `https://api.coinmarketcap.com/data-api/v3/cryptocurrency/detail/chart?id=${cmcId}&range=${CMC_RANGE[range]}`;
  const payload = await readJson(url) as { data?: { points?: Record<string, { v?: number[]; c?: number[] }> } };
  const points = Object.entries(payload.data?.points ?? {})
    .map(([stamp, point]) => ({ t: Number(stamp) * (Number(stamp) < 1e12 ? 1000 : 1), price: point.c?.[0] ?? point.v?.[0] ?? NaN }))
    .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.price))
    .sort((a, b) => a.t - b.t);
  if (points.length < 2) throw new Error("CoinMarketCap chart was empty");
  return points;
}

async function fetchChartFromGecko(coin: "doge" | "trump", range: ChartRange): Promise<Array<{ t: number; price: number }>> {
  const geckoId = MEME_COINS[coin].geckoId;
  const url = `https://api.coingecko.com/api/v3/coins/${geckoId}/market_chart?vs_currency=usd&days=${range}`;
  const data = await readJson(url) as { prices?: Array<[number, number]> };
  return (data.prices ?? []).map(([t, price]) => ({ t, price }));
}

async function fetchChart(coin: "doge" | "trump", range: ChartRange): Promise<{ chart: Array<{ t: number; price: number }>; source: string; attribution: string }> {
  try {
    return { chart: await fetchChartFromCmc(coin, range), source: "coinmarketcap", attribution: CMC_ATTRIBUTION };
  } catch {
    return { chart: await fetchChartFromGecko(coin, range), source: "coingecko", attribution: GECKO_ATTRIBUTION };
  }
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
      source: cached.source,
      attribution: cached.attribution,
      stale: ticker.stale || cached.stale,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  }
  try {
    const next = await fetchChart(coin, range);
    chartCache.set(cacheKey, { data: next.chart, fetchedAt: now, stale: false, source: next.source, attribution: next.attribution });
    return {
      ...quote,
      chart: next.chart,
      range,
      source: next.source,
      attribution: next.attribution,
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
        source: cached.source,
        attribution: cached.attribution,
        stale: true,
        disclaimer: MEME_COIN_DISCLAIMER,
      };
    }
    return {
      ...quote,
      chart: quote.sparkline.map((price, index) => ({ t: now - (quote.sparkline.length - index) * 60_000, price })),
      range,
      source: ticker.source,
      attribution: ticker.attribution,
      stale: true,
      disclaimer: MEME_COIN_DISCLAIMER,
    };
  }
}

export async function getLiveMemeUsdPrice(coin: "doge" | "trump"): Promise<number | null> {
  const ticker = await getMemeTicker();
  return ticker.quotes.find((row) => row.id === coin)?.priceUsd ?? null;
}
