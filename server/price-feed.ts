/**
 * Live Price Feed — CoinGecko API with 60-second server-side cache.
 * SKY444 has no verified market quote. Failed upstream fetches do not
 * no invented fallback prices are published.
 */

interface PriceData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  image: string;
}

interface CacheEntry {
  data: PriceData[];
  fetchedAt: number;
}

let cache: CacheEntry | null = null;
const CACHE_TTL = 60_000; // 60 seconds

/** Clear the module-level quote cache between isolated tests. */
export function resetLivePriceCacheForTests() {
  cache = null;
}

const COIN_IDS = [
  "bitcoin", "ethereum", "solana", "binancecoin", "cardano",
  "polkadot", "chainlink", "uniswap", "avalanche-2", "matic-network"
];

export type LivePriceSnapshot = {
  data: PriceData[];
  fetchedAt: number | null;
  stale: boolean;
};

export async function fetchLivePricesWithStatus(): Promise<LivePriceSnapshot> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL) {
    return { data: cache.data, fetchedAt: cache.fetchedAt, stale: false };
  }

  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${COIN_IDS.join(",")}&order=market_cap_desc&per_page=10&page=1&sparkline=false&price_change_percentage=24h`;
    const response = await fetch(url, {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
    const data = await response.json() as PriceData[];
    cache = { data, fetchedAt: now };
    return { data, fetchedAt: cache.fetchedAt, stale: false };
  } catch (err) {
    console.warn("[PriceFeed] CoinGecko fetch failed; cached data, if any, is marked stale:", err);
    return { data: cache?.data ?? [], fetchedAt: cache?.fetchedAt ?? null, stale: true };
  }
}

export async function fetchLivePrices(): Promise<PriceData[]> {
  return (await fetchLivePricesWithStatus()).data;
}

export async function fetchTokenPrice(coinId: string): Promise<number | null> {
  const prices = await fetchLivePrices();
  const coin = prices.find(p => p.id === coinId || p.symbol === coinId.toLowerCase());
  return coin?.current_price ?? null;
}

// ═══════════════════════════════════════════════════════════════
// PRICE FEED ENGINE v2 — Extended Market Data
// ═══════════════════════════════════════════════════════════════

export interface ExtendedPriceData extends PriceData {
  high_24h: number;
  low_24h: number;
  ath: number;
  ath_change_percentage: number;
  circulating_supply: number;
  total_supply: number | null;
  max_supply: number | null;
  price_change_percentage_7d?: number;
  price_change_percentage_30d?: number;
  sparkline?: number[];
}

export interface OHLCVBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PriceAlert {
  id: string;
  userId: number;
  coinId: string;
  targetPrice: number;
  direction: "above" | "below";
  triggered: boolean;
  createdAt: number;
  triggeredAt?: number;
}

export interface MarketSummary {
  totalMarketCap: number;
  totalVolume24h: number;
  btcDominance: number;
  ethDominance: number;
  fearGreedIndex: number;
  fearGreedLabel: string;
  activeCoins: number;
  marketCapChange24h: number;
  timestamp: number;
}

export interface PortfolioValuation {
  totalValueUSD: number;
  totalValueBTC: number;
  holdings: Array<{
    coinId: string;
    symbol: string;
    amount: number;
    priceUSD: number;
    valueUSD: number;
    allocation: number;
    change24h: number;
    pnlUSD: number;
    pnlPercent: number;
    costBasis?: number;
  }>;
  totalPnlUSD: number;
  totalPnlPercent: number;
  bestPerformer: string;
  worstPerformer: string;
}

export interface TrendSignal {
  coinId: string;
  signal: "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";
  confidence: number;
  indicators: {
    rsi: number;
    macdSignal: "bullish" | "bearish" | "neutral";
    volumeSpike: boolean;
    priceAboveMa20: boolean;
    priceAboveMa50: boolean;
    bollingerPosition: "upper" | "middle" | "lower";
  };
  reasoning: string[];
  timestamp: number;
}

// ─── Extended Caches ─────────────────────────────────────────

const ohlcvCache = new Map<string, { data: OHLCVBar[]; fetchedAt: number }>();
const priceHistoryCache = new Map<string, { prices: [number, number][]; fetchedAt: number }>();
const priceAlerts: PriceAlert[] = [];
const portfolioSnapshots = new Map<number, { snapshot: PortfolioValuation; timestamp: number }>();
let marketSummaryCache: { data: MarketSummary; fetchedAt: number } | null = null;

const OHLCV_CACHE_TTL = 5 * 60_000;
const MARKET_SUMMARY_TTL = 2 * 60_000;

// ─── All Supported Tokens ─────────────────────────────────────

export const ALL_SUPPORTED_TOKENS = [
  { id: "sky444",          symbol: "SKY444",  name: "SKYCOIN4444",     decimals: 18, mineable: true,  isNative: true  },
  { id: "bitcoin",         symbol: "BTC",     name: "Bitcoin",         decimals: 8,  mineable: true,  isNative: false },
  { id: "ethereum",        symbol: "ETH",     name: "Ethereum",        decimals: 18, mineable: false, isNative: false },
  { id: "solana",          symbol: "SOL",     name: "Solana",          decimals: 9,  mineable: false, isNative: false },
  { id: "dogecoin",        symbol: "DOGE",    name: "Dogecoin",        decimals: 8,  mineable: true,  isNative: false },
  { id: "tether",          symbol: "USDT",    name: "Tether",           decimals: 6,  mineable: false, isNative: false },
  { id: "monero",          symbol: "XMR",     name: "Monero",          decimals: 12, mineable: true,  isNative: false },
  { id: "trump",           symbol: "TRUMP",   name: "Official Trump",  decimals: 6,  mineable: true,  isNative: false },
  { id: "binancecoin",     symbol: "BNB",     name: "BNB",             decimals: 18, mineable: false, isNative: false },
  { id: "cardano",         symbol: "ADA",     name: "Cardano",         decimals: 6,  mineable: false, isNative: false },
  { id: "polkadot",        symbol: "DOT",     name: "Polkadot",        decimals: 10, mineable: false, isNative: false },
  { id: "chainlink",       symbol: "LINK",    name: "Chainlink",       decimals: 18, mineable: false, isNative: false },
  { id: "uniswap",         symbol: "UNI",     name: "Uniswap",         decimals: 18, mineable: false, isNative: false },
  { id: "avalanche-2",     symbol: "AVAX",    name: "Avalanche",       decimals: 18, mineable: false, isNative: false },
  { id: "matic-network",   symbol: "MATIC",   name: "Polygon",         decimals: 18, mineable: false, isNative: false },
];

export const MINEABLE_TOKENS = ALL_SUPPORTED_TOKENS.filter(t => t.mineable).map(t => t.id);

// ─── Fetch Extended Prices ────────────────────────────────────

export async function fetchExtendedPrices(): Promise<ExtendedPriceData[]> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL) {
    return cache.data as ExtendedPriceData[];
  }
  const coinIds = ALL_SUPPORTED_TOKENS.filter(t => t.id !== "sky444" && t.id !== "trump").map(t => t.id);
  try {
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds.join(",")}&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h,7d,30d`;
    const response = await fetch(url, { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status}`);
    const data = await response.json() as ExtendedPriceData[];
    cache = { data, fetchedAt: now };
    return data;
  } catch {
    return [];
  }
}

// ─── OHLCV Data ───────────────────────────────────────────────

export async function fetchOHLCV(coinId: string, days = 7): Promise<OHLCVBar[]> {
  const cacheKey = `${coinId}:${days}`;
  const cached = ohlcvCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < OHLCV_CACHE_TTL) return cached.data;
  try {
    const url = `https://api.coingecko.com/api/v3/coins/${coinId}/ohlc?vs_currency=usd&days=${days}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`OHLCV HTTP ${res.status}`);
    const raw = await res.json() as [number, number, number, number, number][];
    const bars: OHLCVBar[] = raw.map(([ts, o, h, l, c]) => ({ timestamp: ts, open: o, high: h, low: l, close: c, volume: 0 }));
    ohlcvCache.set(cacheKey, { data: bars, fetchedAt: Date.now() });
    return bars;
  } catch {
    return [];
  }
}

// ─── Price History ────────────────────────────────────────────

export async function fetchPriceHistory(coinId: string, days = 30): Promise<[number, number][]> {
  const cacheKey = `hist:${coinId}:${days}`;
  const cached = priceHistoryCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < OHLCV_CACHE_TTL) return cached.prices;
  try {
    const url = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=daily`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`History HTTP ${res.status}`);
    const data = await res.json() as { prices: [number, number][] };
    priceHistoryCache.set(cacheKey, { prices: data.prices, fetchedAt: Date.now() });
    return data.prices;
  } catch {
    return [];
  }
}

// ─── Market Summary ───────────────────────────────────────────

export async function fetchMarketSummary(): Promise<MarketSummary> {
  if (marketSummaryCache && Date.now() - marketSummaryCache.fetchedAt < MARKET_SUMMARY_TTL) {
    return marketSummaryCache.data;
  }
  try {
    const res = await fetch("https://api.coingecko.com/api/v3/global", { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Global HTTP ${res.status}`);
    const json = await res.json() as { data: { total_market_cap: Record<string, number>; total_volume: Record<string, number>; market_cap_percentage: Record<string, number>; market_cap_change_percentage_24h_usd: number; active_cryptocurrencies: number } };
    const d = json.data;
    const summary: MarketSummary = {
      totalMarketCap: d.total_market_cap.usd || 0,
      totalVolume24h: d.total_volume.usd || 0,
      btcDominance: d.market_cap_percentage.btc || 0,
      ethDominance: d.market_cap_percentage.eth || 0,
      fearGreedIndex: 0,
      fearGreedLabel: "Unpublished",
      activeCoins: d.active_cryptocurrencies || 0,
      marketCapChange24h: d.market_cap_change_percentage_24h_usd || 0,
      timestamp: Date.now(),
    };
    marketSummaryCache = { data: summary, fetchedAt: Date.now() };
    return summary;
  } catch {
    return { totalMarketCap: 0, totalVolume24h: 0, btcDominance: 0, ethDominance: 0, fearGreedIndex: 0, fearGreedLabel: "Unpublished", activeCoins: 0, marketCapChange24h: 0, timestamp: Date.now() };
  }
}

// ─── Portfolio Valuation ──────────────────────────────────────

export async function valuatePortfolio(holdings: Array<{ coinId: string; amount: number; costBasis?: number }>): Promise<PortfolioValuation> {
  const prices = await fetchExtendedPrices();
  const priceMap = new Map(prices.map(p => [p.id, p]));
  const btcPrice = priceMap.get("bitcoin")?.current_price || 0;
  let totalValueUSD = 0;
  let totalCostBasis = 0;
  let bestChange = -Infinity;
  let worstChange = Infinity;
  let bestCoin = "";
  let worstCoin = "";
  const valuatedHoldings = holdings.map(h => {
    const priceData = priceMap.get(h.coinId);
    const priceUSD = priceData?.current_price || 0;
    const valueUSD = h.amount * priceUSD;
    const change24h = priceData?.price_change_percentage_24h || 0;
    const costBasis = h.costBasis || 0;
    const pnlUSD = costBasis > 0 ? valueUSD - costBasis : 0;
    const pnlPercent = costBasis > 0 ? (pnlUSD / costBasis) * 100 : 0;
    totalValueUSD += valueUSD;
    totalCostBasis += costBasis;
    if (change24h > bestChange) { bestChange = change24h; bestCoin = h.coinId; }
    if (change24h < worstChange) { worstChange = change24h; worstCoin = h.coinId; }
    return { coinId: h.coinId, symbol: priceData?.symbol || h.coinId, amount: h.amount, priceUSD, valueUSD, allocation: 0, change24h, pnlUSD, pnlPercent, costBasis };
  });
  valuatedHoldings.forEach(h => { h.allocation = totalValueUSD > 0 ? (h.valueUSD / totalValueUSD) * 100 : 0; });
  const totalPnlUSD = totalCostBasis > 0 ? totalValueUSD - totalCostBasis : 0;
  const totalPnlPercent = totalCostBasis > 0 ? (totalPnlUSD / totalCostBasis) * 100 : 0;
  return { totalValueUSD, totalValueBTC: btcPrice > 0 ? totalValueUSD / btcPrice : 0, holdings: valuatedHoldings, totalPnlUSD, totalPnlPercent, bestPerformer: bestCoin, worstPerformer: worstCoin };
}

// ─── Technical Analysis / Trend Signals ──────────────────────

export async function computeTrendSignal(coinId: string): Promise<TrendSignal> {
  const history = await fetchPriceHistory(coinId, 60);
  const closes = history.map(([, p]) => p);
  const rsi = computeRSI(closes, 14);
  const ma20 = computeMA(closes, 20);
  const ma50 = computeMA(closes, 50);
  const currentPrice = closes[closes.length - 1] || 0;
  const { upper, lower } = computeBollinger(closes, 20);
  const macdSignal = computeMACDSignal(closes);
  const volumeSpike = false;
  const priceAboveMa20 = currentPrice > ma20;
  const priceAboveMa50 = currentPrice > ma50;
  const bollingerPosition: TrendSignal["indicators"]["bollingerPosition"] =
    currentPrice >= upper ? "upper" : currentPrice <= lower ? "lower" : "middle";
  let score = 0;
  const reasoning: string[] = [];
  if (rsi < 30) { score += 2; reasoning.push(`RSI oversold (${rsi.toFixed(1)})`); }
  else if (rsi > 70) { score -= 2; reasoning.push(`RSI overbought (${rsi.toFixed(1)})`); }
  if (macdSignal === "bullish") { score += 1; reasoning.push("MACD bullish crossover"); }
  else if (macdSignal === "bearish") { score -= 1; reasoning.push("MACD bearish crossover"); }
  if (priceAboveMa20) { score += 1; reasoning.push("Price above MA20"); }
  if (priceAboveMa50) { score += 1; reasoning.push("Price above MA50"); }
  if (bollingerPosition === "lower") { score += 1; reasoning.push("Near Bollinger lower band"); }
  else if (bollingerPosition === "upper") { score -= 1; reasoning.push("Near Bollinger upper band"); }
  let signal: TrendSignal["signal"] = "neutral";
  if (score >= 3) signal = "strong_buy";
  else if (score >= 1) signal = "buy";
  else if (score <= -3) signal = "strong_sell";
  else if (score <= -1) signal = "sell";
  return { coinId, signal, confidence: Math.min(95, Math.abs(score) * 20 + 40), indicators: { rsi, macdSignal, volumeSpike, priceAboveMa20, priceAboveMa50, bollingerPosition }, reasoning, timestamp: Date.now() };
}

function computeRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = prices.length - period; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function computeMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1] || 0;
  const slice = prices.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function computeBollinger(prices: number[], period = 20): { upper: number; middle: number; lower: number } {
  const ma = computeMA(prices, period);
  if (prices.length < period) return { upper: ma * 1.02, middle: ma, lower: ma * 0.98 };
  const slice = prices.slice(-period);
  const variance = slice.reduce((sum, p) => sum + Math.pow(p - ma, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  return { upper: ma + 2 * stdDev, middle: ma, lower: ma - 2 * stdDev };
}

function computeMACDSignal(prices: number[]): "bullish" | "bearish" | "neutral" {
  if (prices.length < 26) return "neutral";
  const ema12 = computeEMA(prices, 12);
  const ema26 = computeEMA(prices, 26);
  const macd = ema12 - ema26;
  const prevEma12 = computeEMA(prices.slice(0, -1), 12);
  const prevEma26 = computeEMA(prices.slice(0, -1), 26);
  const prevMacd = prevEma12 - prevEma26;
  if (macd > 0 && prevMacd <= 0) return "bullish";
  if (macd < 0 && prevMacd >= 0) return "bearish";
  return "neutral";
}

function computeEMA(prices: number[], period: number): number {
  if (prices.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = prices[0];
  for (let i = 1; i < prices.length; i++) ema = prices[i] * k + ema * (1 - k);
  return ema;
}

// ─── Price Alerts ─────────────────────────────────────────────

export function createPriceAlert(userId: number, coinId: string, targetPrice: number, direction: "above" | "below"): PriceAlert {
  const alert: PriceAlert = { id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, userId, coinId, targetPrice, direction, triggered: false, createdAt: Date.now() };
  priceAlerts.push(alert);
  return alert;
}

export function getUserPriceAlerts(userId: number): PriceAlert[] {
  return priceAlerts.filter(a => a.userId === userId);
}

export function deletePriceAlert(alertId: string, userId: number): boolean {
  const idx = priceAlerts.findIndex(a => a.id === alertId && a.userId === userId);
  if (idx === -1) return false;
  priceAlerts.splice(idx, 1);
  return true;
}

export async function checkPriceAlerts(): Promise<PriceAlert[]> {
  const prices = await fetchExtendedPrices();
  const priceMap = new Map(prices.map(p => [p.id, p.current_price]));
  const triggered: PriceAlert[] = [];
  for (const alert of priceAlerts) {
    if (alert.triggered) continue;
    const currentPrice = priceMap.get(alert.coinId);
    if (currentPrice === undefined) continue;
    const hit = alert.direction === "above" ? currentPrice >= alert.targetPrice : currentPrice <= alert.targetPrice;
    if (hit) { alert.triggered = true; alert.triggeredAt = Date.now(); triggered.push(alert); }
  }
  return triggered;
}

// ─── Swap Rate Engine ─────────────────────────────────────────

export async function getSwapRate(fromCoinId: string, toCoinId: string, amount: number): Promise<{
  fromAmount: number; toAmount: number; rate: number; priceImpact: number; fee: number; feeAmount: number; minReceived: number; slippage: number;
}> {
  const prices = await fetchExtendedPrices();
  const priceMap = new Map(prices.map(p => [p.id, p.current_price]));
  const fromPrice = priceMap.get(fromCoinId) || 0;
  const toPrice = priceMap.get(toCoinId) || 0;
  if (!fromPrice || !toPrice) {
    return { fromAmount: amount, toAmount: 0, rate: 0, priceImpact: 0, fee: 0, feeAmount: 0, minReceived: 0, slippage: 0 };
  }
  const usdValue = amount * fromPrice;
  const fee = 0.003;
  const feeAmount = usdValue * fee;
  const netUSD = usdValue - feeAmount;
  const toAmount = netUSD / toPrice;
  const priceImpact = Math.min(5, (usdValue / 1_000_000) * 0.1);
  const slippage = 0.5;
  const minReceived = toAmount * (1 - slippage / 100);
  return { fromAmount: amount, toAmount, rate: fromPrice / toPrice, priceImpact, fee: fee * 100, feeAmount, minReceived, slippage };
}

// ─── Staking APY Engine ───────────────────────────────────────

export function getStakingAPY(_coinId: string, _lockDays: number): { apy: number; dailyRate: number; projectedReward: number } {
  return { apy: 0, dailyRate: 0, projectedReward: 0 };
}

// ─── Mining Reward Engine ─────────────────────────────────────

export function computeMiningReward(_coinId: string, _hashRatePercent: number, _durationSeconds: number): { reward: number; usdValue: number; hashRate: string; efficiency: number } {
  return { reward: 0, usdValue: 0, hashRate: "0.0 MH/s", efficiency: 0 };
}

// ─── End of price-feed engine v2 ────────────────────────────
