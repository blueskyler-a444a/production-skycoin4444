/**
 * Shared market quotes for the Sky Trading Center and Day Trade Room.
 * Crypto prefers CoinMarketCap when COINMARKETCAP_API_KEY is set, then the
 * existing CoinGecko feed, then CoinGecko public. Stocks try optional keys,
 * then Stooq CSV. FX uses Frankfurter. Metals use gold-api.com. Oil and gas
 * use FRED daily series. Failed fetches never invent prices.
 */
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import {
  COMMODITIES,
  DEFAULT_CATALOG,
  FEATURED_CRYPTO,
  FOREX_PAIRS,
  STOCK_ETF_INDEX,
  catalogBySymbol,
  type CatalogAsset,
} from "@shared/trading-center";
import {
  TRADE_ROOM_ASSETS,
  intervalMs,
  isValidTradeCandle,
  modeledSky444tCandles,
  modeledSky444tPrice,
  roundPrice,
  type TradeCandle,
  type TradeInterval,
  type TradeQuote,
  type TradeSymbol,
} from "@shared/trade-room";
import { fetchLivePrices, fetchOHLCV } from "./price-feed";

type CacheEntry<T> = { data: T; fetchedAt: number; stale: boolean };

const QUOTE_TTL_MS = 20_000;
const CANDLE_TTL_MS = 45_000;
const NEWS_TTL_MS = 5 * 60_000;
const BOOK_TTL_MS = 8_000;

let fetchImpl: typeof fetch = fetch;
let quoteCache: CacheEntry<TradeQuote[]> | null = null;
const candleCache = new Map<string, CacheEntry<TradeCandle[]>>();
const tickHistory = new Map<string, Array<{ t: number; price: number; volume: number }>>();
let newsCache: CacheEntry<NewsItem[]> | null = null;
const bookCache = new Map<string, CacheEntry<OrderBook | null>>();
let topCryptoCache: CacheEntry<CatalogAsset[]> | null = null;

export type NewsItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string | null;
};

export type OrderBook = {
  symbol: string;
  source: string;
  bids: Array<{ price: number; size: number }>;
  asks: Array<{ price: number; size: number }>;
};

export function setSharedPriceFetch(next: typeof fetch) {
  fetchImpl = next;
}

export function resetSharedPriceCache() {
  quoteCache = null;
  candleCache.clear();
  tickHistory.clear();
  newsCache = null;
  bookCache.clear();
  topCryptoCache = null;
}

export function parseProviderTimestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function envKey(name: string): string {
  return (process.env[name] ?? "").trim();
}

async function http(url: string, headers: Record<string, string> = {}) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json,text/csv,text/plain,*/*", ...headers },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

function quote(partial: Partial<TradeQuote> & { symbol: string; name: string }): TradeQuote {
  return {
    price: null,
    change24h: null,
    volume: null,
    high24h: null,
    low24h: null,
    modeled: false,
    source: "unavailable",
    quoteLabel: "Quote unavailable",
    delayLabel: "Unavailable",
    assetClass: catalogBySymbol(partial.symbol)?.assetClass ?? "crypto",
    stale: true,
    sourceObservedAt: null,
    ...partial,
  };
}

function sky444tQuote(now = Date.now(), stale = false): TradeQuote {
  const price = modeledSky444tPrice(now);
  return quote({
    symbol: "SKY444T",
    name: "SKY444T",
    price,
    change24h: roundPrice(((price - SKY444T_TOKEN.utilityCreditUsd) / SKY444T_TOKEN.utilityCreditUsd) * 100),
    volume: 0,
    high24h: price * 1.01,
    low24h: price * 0.99,
    modeled: true,
    source: "modeled-testnet",
    quoteLabel: TRADE_ROOM_ASSETS.SKY444T.quoteLabel,
    delayLabel: "Modeled, not a live market",
    assetClass: "crypto",
    stale,
  });
}

async function quotesFromMemeHub(): Promise<Partial<Record<string, TradeQuote>>> {
  try {
    const loadOptional = new Function("specifier", "return import(specifier)") as (specifier: string) => Promise<{
      getMemeTicker?: () => Promise<{ quotes: Array<{ id: string; priceUsd: number | null; change24h: number | null }>; stale?: boolean }>;
    }>;
    const mod = await loadOptional("./meme-coin-prices");
    if (typeof mod.getMemeTicker !== "function") return {};
    const ticker = await mod.getMemeTicker();
    const out: Partial<Record<string, TradeQuote>> = {};
    for (const row of ticker.quotes) {
      const symbol = row.id === "doge" ? "DOGE" : row.id === "trump" ? "TRUMP" : row.id === "sky444t" ? "SKY444T" : null;
      if (!symbol) continue;
      out[symbol] = quote({
        symbol,
        name: catalogBySymbol(symbol)?.name ?? symbol,
        price: symbol === "SKY444T" ? modeledSky444tPrice() : row.priceUsd,
        change24h: symbol === "SKY444T" ? sky444tQuote().change24h : row.change24h,
        modeled: symbol === "SKY444T",
        source: symbol === "SKY444T" ? "modeled-testnet" : "meme-hub",
        quoteLabel: symbol === "SKY444T" ? TRADE_ROOM_ASSETS.SKY444T.quoteLabel : "Sprint 97 meme hub / CoinGecko",
        delayLabel: symbol === "SKY444T" ? "Modeled, not a live market" : "Public crypto quote",
        assetClass: "crypto",
        stale: Boolean(ticker.stale),
      });
    }
    return out;
  } catch {
    return {};
  }
}

async function quotesFromCmc(): Promise<TradeQuote[]> {
  const key = envKey("COINMARKETCAP_API_KEY");
  if (!key) return [];
  const response = await http(
    "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?limit=20&convert=USD",
    { "X-CMC_PRO_API_KEY": key },
  );
  const json = await response.json() as {
    data?: Array<{
      id: number;
      symbol: string;
      name: string;
      last_updated?: string;
      quote?: { USD?: { price?: number; percent_change_24h?: number; volume_24h?: number; last_updated?: string } };
    }>;
  };
  const rows = json.data ?? [];
  topCryptoCache = {
    data: rows.map((row) => ({
      symbol: row.symbol,
      name: row.name,
      assetClass: "crypto" as const,
      cmcId: row.id,
      cmcSymbol: row.symbol,
    })),
    fetchedAt: Date.now(),
    stale: false,
  };
  const featured = FEATURED_CRYPTO.filter((asset) => asset.cmcId).map((asset) => asset.cmcId);
  const extraIds = featured.filter((id) => !rows.some((row) => row.id === id));
  let extra: typeof rows = [];
  if (extraIds.length > 0) {
    const extraRes = await http(
      `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?id=${extraIds.join(",")}&convert=USD`,
      { "X-CMC_PRO_API_KEY": key },
    );
    const extraJson = await extraRes.json() as { data?: Record<string, (typeof rows)[number]> };
    extra = Object.values(extraJson.data ?? {});
  }
  return [...rows, ...extra].map((row) => quote({
    symbol: row.symbol === "TRUMP" ? "TRUMP" : row.symbol,
    name: row.name,
    price: row.quote?.USD?.price ?? null,
    change24h: row.quote?.USD?.percent_change_24h ?? null,
    volume: row.quote?.USD?.volume_24h ?? null,
    source: "coinmarketcap",
    quoteLabel: "CoinMarketCap",
    delayLabel: "CoinMarketCap latest",
    assetClass: "crypto",
    stale: false,
    sourceObservedAt: parseProviderTimestamp(row.last_updated ?? row.quote?.USD?.last_updated),
  }));
}

async function topFromCoinGecko(): Promise<CatalogAsset[]> {
  if (topCryptoCache && Date.now() - topCryptoCache.fetchedAt < 60_000) return topCryptoCache.data;
  const response = await http("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&price_change_percentage=24h");
  const rows = await response.json() as Array<{ id: string; symbol: string; name: string }>;
  const data = rows.map((row) => ({
    symbol: row.symbol.toUpperCase(),
    name: row.name,
    assetClass: "crypto" as const,
    geckoId: row.id,
  }));
  topCryptoCache = { data, fetchedAt: Date.now(), stale: false };
  return data;
}

async function quotesFromCoinGecko(ids: string[]): Promise<TradeQuote[]> {
  if (ids.length === 0) return [];
  const response = await http(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids.join(",")}&price_change_percentage=24h`);
  const rows = await response.json() as Array<{
    id: string;
    symbol: string;
    name: string;
    current_price: number;
    price_change_percentage_24h: number;
    total_volume: number;
    high_24h: number;
    low_24h: number;
    last_updated_at?: string;
  }>;
  return rows.map((row) => {
    const featured = FEATURED_CRYPTO.find((asset) => asset.geckoId === row.id);
    return quote({
      symbol: featured?.symbol ?? row.symbol.toUpperCase(),
      name: featured?.name ?? row.name,
      price: row.current_price,
      change24h: row.price_change_percentage_24h,
      volume: row.total_volume,
      high24h: row.high_24h,
      low24h: row.low_24h,
      source: "coingecko-public",
      quoteLabel: "CoinGecko public",
      delayLabel: "Public crypto quote",
      assetClass: "crypto",
      stale: false,
      sourceObservedAt: parseProviderTimestamp(row.last_updated_at),
    });
  });
}

async function quotesFromExistingFeed(): Promise<TradeQuote[]> {
  try {
    const rows = await fetchLivePrices();
    return rows.map((row) => {
      const featured = FEATURED_CRYPTO.find((asset) => asset.geckoId === row.id);
      return quote({
        symbol: featured?.symbol ?? row.symbol.toUpperCase(),
        name: featured?.name ?? row.name,
        price: row.current_price,
        change24h: row.price_change_percentage_24h,
        volume: row.total_volume,
        source: "price-feed",
        quoteLabel: "Shared CoinGecko price feed",
        delayLabel: "Public crypto quote",
        assetClass: "crypto",
        stale: false,
      });
    });
  } catch {
    return [];
  }
}

function parseStooqCsv(csv: string): { price: number; high: number; low: number; volume: number } | null {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2 || !/symbol/i.test(lines[0] ?? "")) return null;
  const cols = (lines[1] ?? "").split(",");
  const close = Number(cols[6] ?? cols[4]);
  if (!Number.isFinite(close) || close <= 0) return null;
  return { price: close, high: Number(cols[4]) || close, low: Number(cols[5]) || close, volume: Number(cols[7]) || 0 };
}

async function quoteFromOptionalEquity(symbol: string): Promise<TradeQuote | null> {
  const finnhub = envKey("FINNHUB_API_KEY");
  if (finnhub) {
    try {
      const response = await http(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(finnhub)}`);
      const json = await response.json() as { c?: number; h?: number; l?: number; dp?: number };
      if (json.c && json.c > 0) {
        return quote({
          symbol,
          name: catalogBySymbol(symbol)?.name ?? symbol,
          price: json.c,
          change24h: json.dp ?? null,
          high24h: json.h ?? null,
          low24h: json.l ?? null,
          source: "finnhub",
          quoteLabel: "Finnhub",
          delayLabel: "Delayed 15 min",
          assetClass: catalogBySymbol(symbol)?.assetClass ?? "stock",
          stale: false,
        });
      }
    } catch { /* try next source */ }
  }
  const twelve = envKey("TWELVEDATA_API_KEY");
  if (twelve) {
    try {
      const response = await http(`https://api.twelvedata.com/quote?symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(twelve)}`);
      const json = await response.json() as { close?: string; high?: string; low?: string; percent_change?: string; volume?: string };
      const price = Number(json.close);
      if (price > 0) {
        return quote({
          symbol,
          name: catalogBySymbol(symbol)?.name ?? symbol,
          price,
          change24h: Number(json.percent_change) || null,
          high24h: Number(json.high) || null,
          low24h: Number(json.low) || null,
          volume: Number(json.volume) || null,
          source: "twelvedata",
          quoteLabel: "Twelve Data",
          delayLabel: "Delayed 15 min",
          assetClass: catalogBySymbol(symbol)?.assetClass ?? "stock",
          stale: false,
        });
      }
    } catch { /* try next source */ }
  }
  const alpha = envKey("ALPHA_VANTAGE_API_KEY");
  if (alpha) {
    try {
      const response = await http(`https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(alpha)}`);
      const json = await response.json() as { "Global Quote"?: Record<string, string> };
      const row = json["Global Quote"] ?? {};
      const price = Number(row["05. price"]);
      if (price > 0) {
        return quote({
          symbol,
          name: catalogBySymbol(symbol)?.name ?? symbol,
          price,
          change24h: Number(String(row["10. change percent"] ?? "").replace("%", "")) || null,
          high24h: Number(row["03. high"]) || null,
          low24h: Number(row["04. low"]) || null,
          volume: Number(row["06. volume"]) || null,
          source: "alpha-vantage",
          quoteLabel: "Alpha Vantage",
          delayLabel: "Delayed 15 min",
          assetClass: catalogBySymbol(symbol)?.assetClass ?? "stock",
          stale: false,
        });
      }
    } catch { /* try next source */ }
  }
  return null;
}

async function quoteFromStooq(asset: CatalogAsset): Promise<TradeQuote | null> {
  if (!asset.stooq) return null;
  try {
    const response = await http(`https://stooq.com/q/l/?s=${encodeURIComponent(asset.stooq)}&f=sd2t2ohlcv&h&e=csv`);
    const parsed = parseStooqCsv(await response.text());
    if (!parsed) return null;
    return quote({
      symbol: asset.symbol,
      name: asset.name,
      price: parsed.price,
      high24h: parsed.high,
      low24h: parsed.low,
      volume: parsed.volume,
      source: "stooq",
      quoteLabel: "Stooq CSV",
      delayLabel: "Delayed 15 min",
      assetClass: asset.assetClass,
      stale: false,
    });
  } catch {
    return null;
  }
}

async function quotesFromFrankfurter(): Promise<TradeQuote[]> {
  const response = await http("https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CAD,AUD");
  const json = await response.json() as { rates?: Record<string, number>; date?: string };
  const rates = json.rates ?? {};
  const usdPerEur = rates.EUR ? 1 / rates.EUR : null;
  const usdPerGbp = rates.GBP ? 1 / rates.GBP : null;
  return FOREX_PAIRS.map((pair) => {
    let price: number | null = null;
    if (pair.symbol === "EURUSD") price = usdPerEur;
    if (pair.symbol === "GBPUSD") price = usdPerGbp;
    if (pair.symbol === "USDJPY") price = rates.JPY ?? null;
    if (pair.symbol === "USDCAD") price = rates.CAD ?? null;
    if (pair.symbol === "AUDUSD") price = rates.AUD ? 1 / rates.AUD : null;
    return quote({
      symbol: pair.symbol,
      name: pair.name,
      price,
      source: "frankfurter",
      quoteLabel: "Frankfurter / ECB reference",
      delayLabel: `ECB reference ${json.date ?? "daily"}`,
      assetClass: "forex",
      stale: price == null,
      sourceObservedAt: parseProviderTimestamp(json.date),
    });
  });
}

async function quotesFromMetals(): Promise<TradeQuote[]> {
  const out: TradeQuote[] = [];
  for (const asset of COMMODITIES.filter((row) => row.goldApi)) {
    try {
      const response = await http(`https://api.gold-api.com/price/${asset.goldApi}`);
      const json = await response.json() as { price?: number };
      out.push(quote({
        symbol: asset.symbol,
        name: asset.name,
        price: json.price ?? null,
        source: "gold-api",
        quoteLabel: "gold-api.com spot",
        delayLabel: "Spot, cached 30s",
        assetClass: "commodity",
        stale: json.price == null,
      }));
    } catch {
      out.push(quote({ symbol: asset.symbol, name: asset.name, assetClass: "commodity" }));
    }
  }
  return out;
}

async function quoteFromFred(asset: CatalogAsset): Promise<TradeQuote | null> {
  if (!asset.fred) return null;
  try {
    const response = await http(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${asset.fred}`);
    const lines = (await response.text()).trim().split(/\r?\n/).filter((line) => /\d{4}-\d{2}-\d{2},[0-9.]+/.test(line));
    const last = lines.at(-1)?.split(",") ?? [];
    const prev = lines.at(-2)?.split(",") ?? [];
    const price = Number(last[1]);
    const previous = Number(prev[1]);
    if (!Number.isFinite(price) || price <= 0) return null;
    const change24h = previous > 0 ? ((price - previous) / previous) * 100 : null;
    return quote({
      symbol: asset.symbol,
      name: asset.name,
      price,
      change24h,
      source: "fred",
      quoteLabel: `FRED ${asset.fred}`,
      delayLabel: `FRED observation ${last[0] ?? "date unavailable"}`,
      assetClass: "commodity",
      stale: false,
      sourceObservedAt: parseProviderTimestamp(last[0]),
    });
  } catch {
    return null;
  }
}

function rememberTicks(quotes: TradeQuote[], now: number) {
  for (const item of quotes) {
    if (item.price == null) continue;
    const series = tickHistory.get(item.symbol) ?? [];
    series.push({ t: now, price: item.price, volume: item.volume ?? 0 });
    tickHistory.set(item.symbol, series.slice(-240));
  }
}

export async function getTradingCatalog(): Promise<CatalogAsset[]> {
  let top: CatalogAsset[] = [];
  try {
    if (envKey("COINMARKETCAP_API_KEY") && topCryptoCache) top = topCryptoCache.data;
    else top = await topFromCoinGecko();
  } catch {
    top = [];
  }
  const seen = new Set(DEFAULT_CATALOG.map((asset) => asset.symbol));
  return [...DEFAULT_CATALOG, ...top.filter((asset) => !seen.has(asset.symbol))];
}

export async function getTradeRoomQuotes(now = Date.now(), extraSymbols: string[] = []): Promise<{
  quotes: TradeQuote[];
  movers: TradeQuote[];
  attribution: string;
  fetchedAt: number;
  stale: boolean;
}> {
  if (quoteCache && extraSymbols.length === 0 && now - quoteCache.fetchedAt < QUOTE_TTL_MS) {
    return packQuotes(quoteCache.data, quoteCache.fetchedAt, quoteCache.stale);
  }
  const merged = new Map<string, TradeQuote>();
  merged.set("SKY444T", sky444tQuote(now));
  let stale = false;
  try {
    const cmc = await quotesFromCmc();
    for (const row of cmc) merged.set(row.symbol, row);
  } catch {
    stale = true;
  }
  const feed = await quotesFromExistingFeed();
  for (const row of feed) if (!merged.get(row.symbol)?.price) merged.set(row.symbol, row);
  const hub = await quotesFromMemeHub();
  for (const row of Object.values(hub)) if (row && !merged.get(row.symbol)?.price) merged.set(row.symbol, row);
  try {
    const top = await topFromCoinGecko();
    const ids = [...new Set([
      ...FEATURED_CRYPTO.map((asset) => asset.geckoId).filter((id): id is string => Boolean(id)),
      ...top.map((asset) => asset.geckoId).filter((id): id is string => Boolean(id)),
    ])];
    const gecko = await quotesFromCoinGecko(ids);
    for (const row of gecko) if (!merged.get(row.symbol)?.price) merged.set(row.symbol, row);
  } catch {
    stale = true;
  }
  const equityAssets = [
    ...STOCK_ETF_INDEX,
    ...extraSymbols
      .map((symbol) => catalogBySymbol(symbol) ?? { symbol, name: symbol, assetClass: "stock" as const, stooq: `${symbol.toLowerCase()}.us` })
      .filter((asset) => asset.assetClass === "stock" || asset.assetClass === "etf" || asset.assetClass === "index"),
  ];
  const equityQuotes = await Promise.all(equityAssets.map(async (asset) => {
    const keyed = await quoteFromOptionalEquity(asset.symbol);
    const stooq = keyed ?? await quoteFromStooq(asset);
    return stooq ?? quote({
      symbol: asset.symbol,
      name: asset.name,
      assetClass: asset.assetClass,
      quoteLabel: "No keyless stock quote available",
      delayLabel: "Unavailable",
    });
  }));
  for (const row of equityQuotes) {
    const existing = merged.get(row.symbol);
    if (existing?.price != null && row.price == null) continue;
    merged.set(row.symbol, row);
  }
  try {
    for (const row of await quotesFromFrankfurter()) merged.set(row.symbol, row);
  } catch {
    stale = true;
    for (const pair of FOREX_PAIRS) {
      if (!merged.get(pair.symbol)?.price) merged.set(pair.symbol, quote({ symbol: pair.symbol, name: pair.name, assetClass: "forex" }));
    }
  }
  for (const row of await quotesFromMetals()) merged.set(row.symbol, row);
  for (const asset of COMMODITIES.filter((row) => row.fred)) {
    const fred = await quoteFromFred(asset);
    const stooq = fred ?? await quoteFromStooq(asset);
    merged.set(asset.symbol, stooq ?? quote({ symbol: asset.symbol, name: asset.name, assetClass: "commodity" }));
  }
  const quotes = [...merged.values()];
  rememberTicks(quotes, now);
  quoteCache = { data: quotes, fetchedAt: now, stale };
  return packQuotes(quotes, now, stale);
}

function packQuotes(quotes: TradeQuote[], fetchedAt: number, stale: boolean) {
  const movers = [...quotes]
    .filter((item) => item.change24h != null)
    .sort((a, b) => Math.abs(b.change24h ?? 0) - Math.abs(a.change24h ?? 0));
  return {
    quotes,
    movers,
    attribution: "Crypto: CoinMarketCap when keyed, otherwise CoinGecko public. FX: Frankfurter/ECB. Metals: gold-api.com. Oil and gas: FRED daily. Stocks: optional Finnhub/Twelve Data/Alpha Vantage, then Stooq. SKY444T is a modeled testnet credit.",
    fetchedAt,
    stale,
  };
}

export async function getTradeRoomPriceMap(now = Date.now()): Promise<Partial<Record<TradeSymbol, number | null>>> {
  const { quotes } = await getTradeRoomQuotes(now);
  return Object.fromEntries(quotes.map((item) => [item.symbol, item.price]));
}

function candlesFromTicks(symbol: string, interval: TradeInterval, now: number): TradeCandle[] {
  const ticks = tickHistory.get(symbol) ?? [];
  if (ticks.length === 0) return [];
  const step = intervalMs(interval);
  const buckets = new Map<number, TradeCandle>();
  for (const tick of ticks) {
    const t = Math.floor(tick.t / step) * step;
    const current = buckets.get(t);
    if (!current) buckets.set(t, { t, open: tick.price, high: tick.price, low: tick.price, close: tick.price, volume: tick.volume });
    else {
      current.high = Math.max(current.high, tick.price);
      current.low = Math.min(current.low, tick.price);
      current.close = tick.price;
      current.volume = Math.max(current.volume, tick.volume);
    }
  }
  return [...buckets.values()].sort((a, b) => a.t - b.t).slice(-80).map((candle) => ({ ...candle, t: Math.min(candle.t, now) }));
}

function candlesFromPrices(points: Array<{ t: number; price: number }>, interval: TradeInterval): TradeCandle[] {
  const step = intervalMs(interval);
  const buckets = new Map<number, TradeCandle>();
  for (const point of points) {
    const t = Math.floor(point.t / step) * step;
    const current = buckets.get(t);
    if (!current) buckets.set(t, { t, open: point.price, high: point.price, low: point.price, close: point.price, volume: 0 });
    else {
      current.high = Math.max(current.high, point.price);
      current.low = Math.min(current.low, point.price);
      current.close = point.price;
    }
  }
  return [...buckets.values()].sort((a, b) => a.t - b.t).slice(-80);
}

export async function getTradeRoomCandles(symbol: TradeSymbol, interval: TradeInterval, now = Date.now()): Promise<{
  symbol: TradeSymbol;
  interval: TradeInterval;
  candles: TradeCandle[];
  modeled: boolean;
  source: string;
}> {
  if (symbol === "SKY444T") {
    return { symbol, interval, candles: modeledSky444tCandles(interval, now), modeled: true, source: "modeled-testnet" };
  }
  const cacheKey = `${symbol}:${interval}`;
  const cached = candleCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < CANDLE_TTL_MS) {
    return { symbol, interval, candles: cached.data, modeled: false, source: cached.stale ? "cache-stale" : "cache" };
  }
  const asset = catalogBySymbol(symbol);
  try {
    if (asset?.coinbase) {
      const granularity = interval === "1m" ? 60 : interval === "5m" ? 300 : 3600;
      const response = await http(`https://api.exchange.coinbase.com/products/${asset.coinbase}/candles?granularity=${granularity}`);
      const rows = await response.json() as Array<[number, number, number, number, number, number]>;
      const candles = rows.slice(0, 80).reverse()
        .map(([t, low, high, open, close, volume]) => ({ t: t * 1000, open, high, low, close, volume }))
        .filter(isValidTradeCandle);
      if (candles.length === 0) throw new Error("Coinbase returned no valid candles.");
      candleCache.set(cacheKey, { data: candles, fetchedAt: now, stale: false });
      return { symbol, interval, candles, modeled: false, source: "coinbase-public" };
    }
    if (asset?.geckoId || FEATURED_CRYPTO.some((row) => row.symbol === symbol)) {
      const geckoId = asset?.geckoId ?? FEATURED_CRYPTO.find((row) => row.symbol === symbol)?.geckoId;
      if (geckoId) {
        const days = interval === "1h" ? 7 : 1;
        const response = await http(`https://api.coingecko.com/api/v3/coins/${geckoId}/market_chart?vs_currency=usd&days=${days}`);
        const data = await response.json() as { prices?: Array<[number, number]> };
        let candles = candlesFromPrices((data.prices ?? []).map(([t, price]) => ({ t, price })), interval).filter(isValidTradeCandle);
        if (interval === "1m") {
          const ticks = candlesFromTicks(symbol, interval, now);
          if (ticks.length >= 3) candles = ticks.filter(isValidTradeCandle);
        }
        if (candles.length === 0) {
          const ohlc = await fetchOHLCV(geckoId, days);
          candles = ohlc.map((bar) => ({ t: bar.timestamp, open: bar.open, high: bar.high, low: bar.low, close: bar.close, volume: bar.volume })).filter(isValidTradeCandle);
        }
        if (candles.length === 0) throw new Error("CoinGecko returned no valid candles.");
        candleCache.set(cacheKey, { data: candles, fetchedAt: now, stale: false });
        return { symbol, interval, candles, modeled: false, source: "coingecko-public" };
      }
    }
    if (asset?.fred) {
      const response = await http(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${asset.fred}`);
      const points = (await response.text()).trim().split(/\r?\n/).flatMap((line) => {
        const [day, value] = line.split(",");
        const price = Number(value);
        const t = Date.parse(`${day}T00:00:00Z`);
        return Number.isFinite(price) && Number.isFinite(t) ? [{ t, price }] : [];
      }).slice(-80);
      const candles = points.map((point) => ({ t: point.t, open: point.price, high: point.price, low: point.price, close: point.price, volume: 0 })).filter(isValidTradeCandle);
      if (candles.length === 0) throw new Error("FRED returned no valid candles.");
      candleCache.set(cacheKey, { data: candles, fetchedAt: now, stale: false });
      return { symbol, interval, candles, modeled: false, source: "fred" };
    }
    const ticks = candlesFromTicks(symbol, interval, now).filter(isValidTradeCandle);
    if (ticks.length > 0) candleCache.set(cacheKey, { data: ticks, fetchedAt: now, stale: false });
    return { symbol, interval, candles: ticks, modeled: false, source: ticks.length ? "ticks" : "unavailable" };
  } catch {
    const fallback = candlesFromTicks(symbol, interval, now).filter(isValidTradeCandle);
    if (cached && cached.data.length > 0) return { symbol, interval, candles: cached.data, modeled: false, source: "cache-stale" };
    return { symbol, interval, candles: fallback, modeled: false, source: fallback.length ? "ticks" : "unavailable" };
  }
}

export async function getCryptoOrderBook(symbol: string): Promise<OrderBook | null> {
  const asset = catalogBySymbol(symbol) ?? FEATURED_CRYPTO.find((row) => row.symbol === symbol);
  if (!asset?.coinbase) return null;
  const cached = bookCache.get(symbol);
  if (cached && Date.now() - cached.fetchedAt < BOOK_TTL_MS) return cached.data;
  try {
    const response = await http(`https://api.exchange.coinbase.com/products/${asset.coinbase}/book?level=2`);
    const json = await response.json() as { bids?: string[][]; asks?: string[][] };
    const book: OrderBook = {
      symbol,
      source: "Coinbase Exchange public book",
      bids: (json.bids ?? []).slice(0, 8).map((row) => ({ price: Number(row[0]), size: Number(row[1]) })),
      asks: (json.asks ?? []).slice(0, 8).map((row) => ({ price: Number(row[0]), size: Number(row[1]) })),
    };
    bookCache.set(symbol, { data: book, fetchedAt: Date.now(), stale: false });
    return book;
  } catch {
    bookCache.set(symbol, { data: null, fetchedAt: Date.now(), stale: true });
    return null;
  }
}

function parseRss(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.split(/<item[\s>]/i).slice(1);
  for (const block of blocks.slice(0, 12)) {
    const title = block.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/i)?.[1] ?? block.match(/<title>(.*?)<\/title>/i)?.[1];
    const url = block.match(/<link>(.*?)<\/link>/i)?.[1];
    const publishedAt = block.match(/<pubDate>(.*?)<\/pubDate>/i)?.[1] ?? null;
    if (!title || !url) continue;
    items.push({
      id: `${source}-${items.length}-${title.slice(0, 24)}`,
      title: title.replace(/<[^>]+>/g, "").trim(),
      url: url.trim(),
      source,
      publishedAt,
    });
  }
  return items;
}

export async function getMarketNews(): Promise<{ items: NewsItem[]; attribution: string }> {
  if (newsCache && Date.now() - newsCache.fetchedAt < NEWS_TTL_MS) {
    return { items: newsCache.data, attribution: "Headlines from CoinDesk RSS. Links go to the publisher." };
  }
  try {
    const response = await http("https://www.coindesk.com/arc/outboundfeeds/rss/");
    const items = parseRss(await response.text(), "CoinDesk");
    newsCache = { data: items, fetchedAt: Date.now(), stale: false };
    return { items, attribution: "Headlines from CoinDesk RSS. Links go to the publisher." };
  } catch {
    return { items: newsCache?.data ?? [], attribution: "News feed unavailable. No invented headlines." };
  }
}

export function unusualTapeFlags(quotes: TradeQuote[]): Array<{ symbol: string; note: string }> {
  const flags: Array<{ symbol: string; note: string }> = [];
  const volumes = quotes.map((item) => item.volume ?? 0).filter((value) => value > 0).sort((a, b) => a - b);
  const median = volumes[Math.floor(volumes.length / 2)] ?? 0;
  for (const item of quotes) {
    if (item.change24h != null && Math.abs(item.change24h) >= 6) {
      flags.push({ symbol: item.symbol, note: `${item.symbol} moved ${item.change24h.toFixed(2)}% — unusual volatility on this board.` });
    }
    if (median > 0 && (item.volume ?? 0) > median * 3) {
      flags.push({ symbol: item.symbol, note: `${item.symbol} volume is well above the board median.` });
    }
  }
  return flags.slice(0, 8);
}
