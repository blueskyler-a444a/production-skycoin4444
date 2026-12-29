import { SKY444T_TOKEN } from "./sky444t-treasury";

export const MEME_COIN_IDS = ["doge", "trump", "sky444t"] as const;
export type MemeCoinId = (typeof MEME_COIN_IDS)[number];
export type PayableMemeCoinId = "doge" | "trump";

export const TRUMP_SOLANA_MINT = "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN";
export const TRUMP_MINT_SOURCES = [
  "https://gettrumpmemes.com/",
  "https://www.coingecko.com/en/coins/official-trump",
  "https://coinmarketcap.com/currencies/official-trump/",
  "https://solscan.io/token/6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
] as const;

export const MEME_COIN_QUOTE_TTL_MS = 15 * 60 * 1000;
export const DOGE_CONFIRMATIONS_REQUIRED = 6;
export const TRUMP_CONFIRMATIONS_REQUIRED = 1;
export const MEME_COIN_AMOUNT_EPSILON = 1e-8;

export const MEME_COIN_DISCLAIMER =
  "DOGE and TRUMP are volatile meme coins. Prices can move sharply. Nothing on Skycoin4444 is an investment offer, a promise of returns, or financial advice. SKY444T is a testnet utility credit, not a market coin.";

export const SKY444T_TICKER_LABEL = "testnet utility credit";

export const MEME_COINS = {
  doge: {
    id: "doge" as const,
    symbol: "DOGE",
    name: "Dogecoin",
    geckoId: "dogecoin",
    cmcId: 74,
    cmcSlug: "dogecoin",
    cmcUrl: "https://coinmarketcap.com/currencies/dogecoin/",
    chain: "Dogecoin",
    decimals: 8,
    payable: true,
    href: "/coins/doge",
  },
  trump: {
    id: "trump" as const,
    symbol: "TRUMP",
    name: "TRUMP",
    geckoId: "official-trump",
    cmcId: 35336,
    cmcSlug: "official-trump",
    cmcUrl: "https://coinmarketcap.com/currencies/official-trump/",
    chain: "Solana",
    decimals: 6,
    payable: true,
    href: "/coins/trump",
    mint: TRUMP_SOLANA_MINT,
  },
  sky444t: {
    id: "sky444t" as const,
    symbol: "SKY444T",
    name: "SKY444T",
    geckoId: null,
    cmcId: null,
    cmcSlug: null,
    cmcUrl: null,
    chain: SKY444T_TOKEN.network,
    decimals: 0,
    payable: false,
    href: "/token",
    modeledUsd: SKY444T_TOKEN.utilityCreditUsd,
    label: SKY444T_TICKER_LABEL,
  },
} as const;

export const MEME_GAME_SKINS = [
  { id: "doge-moon", href: "/game/doge-moon", title: "Doge to the Moon", game: "crash", coin: "doge" },
  { id: "doge-flip", href: "/game/doge-flip", title: "Doge Coin Flip", game: "coinflip", coin: "doge" },
  { id: "doge-plinko", href: "/game/doge-plinko", title: "Doge Plinko", game: "plinko", coin: "doge" },
  { id: "trump-flip", href: "/game/trump-flip", title: "Meme Coin Flip", game: "coinflip", coin: "trump" },
  { id: "trump-plinko", href: "/game/trump-plinko", title: "Meme Coin Plinko", game: "plinko", coin: "trump" },
] as const;

export function isPayableMemeCoin(value: string): value is PayableMemeCoinId {
  return value === "doge" || value === "trump";
}

export function formatMemeUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(6)}`;
}

export function formatMemeChange(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}
