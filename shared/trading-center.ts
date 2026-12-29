export const TRADING_CENTER_PATH = "/crypto";
export const TRADE_ROOM_PATH = "/trade-room";
export const TRADING_INTEGRATIONS_PATH = "/trading/integrations";
export const TRADING_LESSONS_PATH = "/crypto/lessons";

export const TRADING_FOOTER_DISCLAIMER =
  "Educational and simulated trading only. Not financial advice. Skycoin4444 is not a broker, exchange or investment adviser.";

export const SIMULATED_BADGE = "SIMULATED";

export type AssetClass = "crypto" | "stock" | "etf" | "index" | "forex" | "commodity";

export type CatalogAsset = {
  symbol: string;
  name: string;
  assetClass: AssetClass;
  geckoId?: string;
  cmcId?: number;
  cmcSymbol?: string;
  stooq?: string;
  fred?: string;
  goldApi?: string;
  fxBase?: string;
  fxQuote?: string;
  coinbase?: string;
  modeled?: boolean;
};

export const FEATURED_CRYPTO: CatalogAsset[] = [
  { symbol: "SKY444T", name: "SKY444T", assetClass: "crypto", modeled: true },
  { symbol: "BTC", name: "Bitcoin", assetClass: "crypto", geckoId: "bitcoin", cmcId: 1, cmcSymbol: "BTC", coinbase: "BTC-USD" },
  { symbol: "ETH", name: "Ethereum", assetClass: "crypto", geckoId: "ethereum", cmcId: 1027, cmcSymbol: "ETH", coinbase: "ETH-USD" },
  { symbol: "SOL", name: "Solana", assetClass: "crypto", geckoId: "solana", cmcId: 5426, cmcSymbol: "SOL", coinbase: "SOL-USD" },
  { symbol: "DOGE", name: "Dogecoin", assetClass: "crypto", geckoId: "dogecoin", cmcId: 74, cmcSymbol: "DOGE", coinbase: "DOGE-USD" },
  { symbol: "TRUMP", name: "Official Trump", assetClass: "crypto", geckoId: "official-trump", cmcId: 35336, cmcSymbol: "TRUMP" },
];

export const STOCK_ETF_INDEX: CatalogAsset[] = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF", assetClass: "etf", stooq: "spy.us" },
  { symbol: "QQQ", name: "Invesco QQQ", assetClass: "etf", stooq: "qqq.us" },
  { symbol: "DIA", name: "SPDR Dow Jones ETF", assetClass: "etf", stooq: "dia.us" },
  { symbol: "AAPL", name: "Apple", assetClass: "stock", stooq: "aapl.us" },
  { symbol: "MSFT", name: "Microsoft", assetClass: "stock", stooq: "msft.us" },
  { symbol: "NVDA", name: "NVIDIA", assetClass: "stock", stooq: "nvda.us" },
  { symbol: "TSLA", name: "Tesla", assetClass: "stock", stooq: "tsla.us" },
  { symbol: "AMZN", name: "Amazon", assetClass: "stock", stooq: "amzn.us" },
];

export const FOREX_PAIRS: CatalogAsset[] = [
  { symbol: "EURUSD", name: "EUR/USD", assetClass: "forex", fxBase: "EUR", fxQuote: "USD", stooq: "eurusd" },
  { symbol: "GBPUSD", name: "GBP/USD", assetClass: "forex", fxBase: "GBP", fxQuote: "USD", stooq: "gbpusd" },
  { symbol: "USDJPY", name: "USD/JPY", assetClass: "forex", fxBase: "USD", fxQuote: "JPY", stooq: "usdjpy" },
  { symbol: "USDCAD", name: "USD/CAD", assetClass: "forex", fxBase: "USD", fxQuote: "CAD", stooq: "usdcad" },
  { symbol: "AUDUSD", name: "AUD/USD", assetClass: "forex", fxBase: "AUD", fxQuote: "USD", stooq: "audusd" },
];

export const COMMODITIES: CatalogAsset[] = [
  { symbol: "XAU", name: "Gold", assetClass: "commodity", goldApi: "XAU", stooq: "xauusd" },
  { symbol: "XAG", name: "Silver", assetClass: "commodity", goldApi: "XAG", stooq: "xagusd" },
  { symbol: "WTI", name: "WTI oil", assetClass: "commodity", fred: "DCOILWTICO", stooq: "cl.f" },
  { symbol: "NG", name: "Natural gas", assetClass: "commodity", fred: "DHHNGSP", stooq: "ng.f" },
];

export const DEFAULT_CATALOG: CatalogAsset[] = [
  ...FEATURED_CRYPTO,
  ...STOCK_ETF_INDEX,
  ...FOREX_PAIRS,
  ...COMMODITIES,
];

export const TRADING_LESSONS = [
  {
    id: "candles",
    title: "Reading candlesticks",
    schoolHref: "/sky-school",
    body: "A candle shows open, high, low, and close for one interval. A green body means the close finished above the open. Wicks mark the extremes. Candles describe what already happened; they do not predict the next bar.",
  },
  {
    id: "rsi",
    title: "RSI basics",
    schoolHref: "/sky-school",
    body: "RSI compares recent up-closes with down-closes on a 0–100 scale. Readings above 70 or below 30 are often called stretched. That is a description of momentum, not a buy or sell instruction.",
  },
  {
    id: "macd",
    title: "MACD basics",
    schoolHref: "/sky-school",
    body: "MACD subtracts a slow EMA from a fast EMA and plots a signal line. Crossovers show a change in momentum on past prices. They are lagging study tools, not forecasts.",
  },
  {
    id: "risk",
    title: "Risk management",
    schoolHref: "/sky-school",
    body: "Paper rooms still need rails: know the simulated cash at risk, use a stop as a practice exit, and never treat a demo win as a real-money plan. This desk cannot place real orders.",
  },
  {
    id: "sizing",
    title: "Position sizing",
    schoolHref: "/sky-school",
    body: "Size is quantity times price. In this simulator, a smaller paper size keeps one bad candle from wiping the demo book. Sizing is arithmetic, not a promise of profit.",
  },
] as const;

export const PLANNED_INTEGRATIONS = [
  { id: "alpaca", name: "Alpaca", note: "Planned brokerage API. Not connected." },
  { id: "coinbase", name: "Coinbase", note: "Planned exchange API. Public market data only today." },
  { id: "kraken", name: "Kraken", note: "Planned exchange API. Not connected." },
] as const;

export function catalogBySymbol(symbol: string): CatalogAsset | undefined {
  return DEFAULT_CATALOG.find((asset) => asset.symbol === symbol.toUpperCase());
}

export function normalizeUserSymbol(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}
