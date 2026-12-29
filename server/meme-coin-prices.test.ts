import { afterEach, describe, expect, it, vi } from "vitest";
import { getMemeTicker, resetMemePriceCache, setMemePriceFetch } from "./meme-coin-prices";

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

describe("meme coin price proxy cache", () => {
  afterEach(() => {
    resetMemePriceCache();
    setMemePriceFetch(fetch);
  });

  it("caches ticker responses inside the TTL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(geckoResponse());
    setMemePriceFetch(fetchMock as unknown as typeof fetch);
    const first = await getMemeTicker(1_000);
    const second = await getMemeTicker(1_500);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(second.quotes.find((quote) => quote.id === "doge")?.priceUsd).toBe(0.12);
    expect(second.quotes.find((quote) => quote.id === "sky444t")?.label).toBe("testnet utility credit");
    expect(second.attribution).toMatch(/CoinGecko/);
  });

  it("falls back to the last cache when CoinGecko rate-limits", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(geckoResponse())
      .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}) });
    setMemePriceFetch(fetchMock as unknown as typeof fetch);
    await getMemeTicker(1_000);
    const stale = await getMemeTicker(1_000 + 61_000);
    expect(stale.stale).toBe(true);
    expect(stale.quotes.find((quote) => quote.id === "trump")?.priceUsd).toBe(8.4);
  });
});
