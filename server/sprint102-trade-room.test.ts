import { afterEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { resetSharedPriceCache, setSharedPriceFetch } from "./shared-price-service";
import { fetchLivePricesWithStatus, resetLivePriceCacheForTests } from "./price-feed";
import { resetTradeRoomHostForTests } from "./trade-room-host";
import { resetTradeRoomMemoryForTests } from "./trade-room-store";

function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: { cookie: "" }, ip: "127.0.0.1" } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

afterEach(() => {
  resetTradeRoomMemoryForTests();
  resetTradeRoomHostForTests();
  resetSharedPriceCache();
  resetLivePriceCacheForTests();
  setSharedPriceFetch(fetch);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("live price feed freshness", () => {
  it("preserves the original timestamp and marks cached data stale after an upstream failure", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-29T12:00:00.000Z"));
    const payload = [{
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      current_price: 90000,
      price_change_percentage_24h: 1,
      market_cap: 1,
      total_volume: 2,
      image: "",
    }];
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } }),
    ));

    const fresh = await fetchLivePricesWithStatus();
    expect(fresh.stale).toBe(false);
    expect(fresh.data).toHaveLength(1);
    const originalFetchedAt = fresh.fetchedAt;

    vi.setSystemTime(new Date("2026-12-29T12:01:01.000Z"));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("upstream unavailable", { status: 503 })));

    const fallback = await fetchLivePricesWithStatus();
    expect(fallback.data).toEqual(payload);
    expect(fallback.fetchedAt).toBe(originalFetchedAt);
    expect(fallback.stale).toBe(true);
  });
});

describe("sprint 102 trade room", () => {
  it("starts a guest paper book and fills a market order from mocked quotes", async () => {
    setSharedPriceFetch(async (input) => {
      const url = String(input);
      if (url.includes("/coins/markets")) {
        return new Response(JSON.stringify([
          { id: "bitcoin", symbol: "btc", name: "Bitcoin", current_price: 100000, price_change_percentage_24h: 1.2, total_volume: 10, high_24h: 101000, low_24h: 99000 },
          { id: "ethereum", symbol: "eth", name: "Ethereum", current_price: 3000, price_change_percentage_24h: -0.4, total_volume: 8, high_24h: 3100, low_24h: 2900 },
          { id: "solana", symbol: "sol", name: "Solana", current_price: 140, price_change_percentage_24h: 2.1, total_volume: 7, high_24h: 145, low_24h: 130 },
          { id: "dogecoin", symbol: "doge", name: "Dogecoin", current_price: 0.12, price_change_percentage_24h: 5.5, total_volume: 6, high_24h: 0.13, low_24h: 0.11 },
          { id: "official-trump", symbol: "trump", name: "Official Trump", current_price: 8.4, price_change_percentage_24h: -3.2, total_volume: 5, high_24h: 9, low_24h: 8 },
        ]), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("frankfurter")) {
        return new Response(JSON.stringify({ date: "2026-12-28", rates: { EUR: 0.9, GBP: 0.8, JPY: 150, CAD: 1.3, AUD: 1.5 } }), { status: 200 });
      }
      if (url.includes("gold-api.com")) {
        return new Response(JSON.stringify({ price: 3600 }), { status: 200 });
      }
      if (url.includes("fred.stlouisfed.org")) {
        return new Response("DATE,VALUE\n2026-12-21,80\n2026-12-22,81\n", { status: 200 });
      }
      if (url.includes("stooq.com")) {
        return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nSPY.US,2026-12-28,22:00:00,500,505,498,502,1000\n", { status: 200 });
      }
      if (url.includes("coindesk.com")) {
        return new Response("<rss><channel><item><title>Desk headline</title><link>https://example.test/news</link></item></channel></rss>", { status: 200 });
      }
      return new Response(JSON.stringify({ prices: [[Date.now(), 100000]] }), { status: 200 });
    });
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.tradeRoom.start();
    expect(started.account.cash).toBe(10000);
    const modeledCreditOrder = await caller.tradeRoom.order({
      token: started.token,
      symbol: "SKY444T",
      side: "long",
      type: "market",
      qty: 1,
    });
    expect(modeledCreditOrder.success).toBe(false);
    if (!modeledCreditOrder.success) expect(modeledCreditOrder.message).toMatch(/fresh paper quote is unavailable/i);
    const placed = await caller.tradeRoom.order({
      token: started.token,
      symbol: "BTC",
      side: "long",
      type: "market",
      qty: 0.01,
    });
    expect(placed.success).toBe(true);
    if (placed.success) expect(placed.account.positions[0]?.symbol).toBe("BTC");
    const snap = await caller.tradeRoom.snapshot({ token: started.token });
    expect(snap.board.quotes.some((quote) => quote.symbol === "SKY444T" && quote.modeled)).toBe(true);
    expect(Number.isFinite(snap.board.fetchedAt)).toBe(true);
    expect(typeof snap.board.stale).toBe("boolean");
    expect(snap.host.caption).toMatch(/not financial advice/i);
  });

  it("refuses paper orders when the market quote is unavailable", async () => {
    const unavailable = async () => new Response("upstream unavailable", { status: 503 });
    setSharedPriceFetch(unavailable);
    vi.stubGlobal("fetch", unavailable);
    resetLivePriceCacheForTests();
    resetSharedPriceCache();
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.tradeRoom.start();
    resetSharedPriceCache();
    const result = await caller.tradeRoom.order({
      token: started.token,
      symbol: "BTC",
      side: "long",
      type: "market",
      qty: 0.01,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.message).toMatch(/fresh paper quote is unavailable/i);
  });

  it("refuses personalized advice questions", async () => {
    const caller = appRouter.createCaller(guestContext());
    const line = await caller.tradeRoom.ask({ visitorId: "visitor-123", question: "Should I buy BTC with my rent money?" });
    expect(line.caption).toMatch(/can't tell you what to buy/i);
    expect(line.caption).toMatch(/not financial advice/i);
  });
});
