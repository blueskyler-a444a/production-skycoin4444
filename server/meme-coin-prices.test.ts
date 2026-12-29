import { afterEach, describe, expect, it, vi } from "vitest";
import { MEME_COINS } from "@shared/meme-coins";
import { getMemeCoinSnapshot, getMemeTicker, resetMemePriceCache, setMemePriceFetch } from "./meme-coin-prices";

function cmcQuotesResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      data: [
        { id: 74, quote: [{ symbol: "USD", price: 0.12, percent_change_24h: 3.5 }] },
        { id: 35336, quote: [{ symbol: "USD", price: 8.4, percent_change_24h: -2.1 }] },
      ],
    }),
  };
}

function cmcChartResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      data: {
        points: {
          "1000": { c: [0.11] },
          "2000": { c: [0.12] },
        },
      },
    }),
  };
}

function geckoResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ([
      {
        id: "dogecoin",
        current_price: 0.12,
        price_change_percentage_24h: 3.5,
        sparkline_in_7d: { price: [0.11, 0.12] },
      },
      {
        id: "official-trump",
        current_price: 8.4,
        price_change_percentage_24h: -2.1,
        sparkline_in_7d: { price: [8.6, 8.4] },
      },
    ]),
  };
}

function geckoChartResponse() {
  return {
    ok: true,
    status: 200,
    json: async () => ({ prices: [[1_000, 0.11], [2_000, 0.12]] }),
  };
}

describe("meme coin market ids", () => {
  it("stores CoinMarketCap ids beside CoinGecko ids", () => {
    expect(MEME_COINS.doge.cmcId).toBe(74);
    expect(MEME_COINS.doge.geckoId).toBe("dogecoin");
    expect(MEME_COINS.doge.cmcUrl).toBe("https://coinmarketcap.com/currencies/dogecoin/");
    expect(MEME_COINS.trump.cmcId).toBe(35336);
    expect(MEME_COINS.trump.cmcSlug).toBe("official-trump");
    expect(MEME_COINS.trump.geckoId).toBe("official-trump");
    expect(MEME_COINS.trump.mint).toBe("6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN");
    expect(MEME_COINS.trump.decimals).toBe(6);
    expect(MEME_COINS.trump.cmcUrl).toBe("https://coinmarketcap.com/currencies/official-trump/");
  });
});

describe("meme coin price proxy cache", () => {
  afterEach(() => {
    resetMemePriceCache();
    setMemePriceFetch(fetch);
    delete process.env.COINMARKETCAP_API_KEY;
  });

  it("caches ticker responses inside the TTL", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("detail/chart")) return cmcChartResponse();
      return cmcQuotesResponse();
    });
    setMemePriceFetch(fetchMock as unknown as typeof fetch);
    const first = await getMemeTicker(1_000);
    const second = await getMemeTicker(1_500);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(first.source).toBe("coinmarketcap");
    expect(second.quotes.find((quote) => quote.id === "doge")?.priceUsd).toBe(0.12);
    expect(second.quotes.find((quote) => quote.id === "doge")?.cmcId).toBe(74);
    expect(second.quotes.find((quote) => quote.id === "trump")?.cmcUrl).toBe("https://coinmarketcap.com/currencies/official-trump/");
    expect(second.quotes.find((quote) => quote.id === "sky444t")?.label).toBe("testnet utility credit");
    expect(second.attribution).toMatch(/CoinMarketCap/);
    const callsAfterFirst = fetchMock.mock.calls.length;
    expect(callsAfterFirst).toBeGreaterThan(0);
    await getMemeTicker(1_800);
    expect(fetchMock).toHaveBeenCalledTimes(callsAfterFirst);
  });

  it("falls back to CoinGecko when CoinMarketCap is unavailable", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("coinmarketcap.com")) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      if (String(url).includes("market_chart")) return geckoChartResponse();
      return geckoResponse();
    });
    setMemePriceFetch(fetchMock as unknown as typeof fetch);
    const ticker = await getMemeTicker(1_000);
    expect(ticker.source).toBe("coingecko");
    expect(ticker.attribution).toMatch(/CoinGecko/);
    expect(ticker.quotes.find((quote) => quote.id === "trump")?.priceUsd).toBe(8.4);
    const snapshot = await getMemeCoinSnapshot("doge", "1", 1_000);
    expect(snapshot.source).toBe("coingecko");
    expect(snapshot.chart).toHaveLength(2);
  });

  it("falls back to the last cache when market data rate-limits", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("detail/chart")) return cmcChartResponse();
      return cmcQuotesResponse();
    });
    setMemePriceFetch(fetchMock as unknown as typeof fetch);
    await getMemeTicker(1_000);
    setMemePriceFetch(vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }) as unknown as typeof fetch);
    const stale = await getMemeTicker(1_000 + 61_000);
    expect(stale.stale).toBe(true);
    expect(stale.quotes.find((quote) => quote.id === "trump")?.priceUsd).toBe(8.4);
  });
});
