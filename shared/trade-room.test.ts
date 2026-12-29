import { describe, expect, it } from "vitest";
import {
  TRADE_ROOM_STARTING_CASH,
  closePaperPosition,
  emptyPaperAccount,
  looksLikePersonalizedAdvice,
  matchPaperAccount,
  modeledSky444tPrice,
  placePaperOrder,
  paperPerformanceInsights,
  withHostDisclaimer,
} from "./trade-room";

describe("paper trading engine", () => {
  it("opens and closes a long with paper cash only", () => {
    const account = emptyPaperAccount({ token: "tokentokentokentoken", handle: "guest" });
    const opened = placePaperOrder(account, { symbol: "BTC", side: "long", type: "market", qty: 0.01 }, 100_000);
    expect(opened.ok).toBe(true);
    expect(account.cash).toBe(TRADE_ROOM_STARTING_CASH - 1000);
    const closed = closePaperPosition(account, account.positions[0]!.id, 110_000);
    expect(closed.ok).toBe(true);
    expect(account.realizedPnl).toBe(100);
    expect(account.positions).toHaveLength(0);
  });

  it("fills a long limit when price trades through", () => {
    const account = emptyPaperAccount({ token: "tokentokentokentoken", handle: "guest" });
    const placed = placePaperOrder(account, { symbol: "ETH", side: "long", type: "limit", qty: 1, limitPrice: 2000 }, 2100);
    expect(placed.ok).toBe(true);
    expect(account.orders[0]?.status).toBe("open");
    const fills = matchPaperAccount(account, { ETH: 1990 });
    expect(fills).toHaveLength(1);
    expect(account.positions[0]?.symbol).toBe("ETH");
  });

  it("honors stop-loss on a short paper position", () => {
    const account = emptyPaperAccount({ token: "tokentokentokentoken", handle: "guest" });
    placePaperOrder(account, { symbol: "SOL", side: "short", type: "market", qty: 2, stopLoss: 160 }, 150);
    const fills = matchPaperAccount(account, { SOL: 161 });
    expect(fills[0]?.reason).toBe("stop-loss");
    expect(account.positions).toHaveLength(0);
  });

  it("keeps SKY444T on a modeled testnet path and blocks advice phrasing", () => {
    expect(modeledSky444tPrice(1_700_000_000_000)).toBeGreaterThan(0.4);
    expect(looksLikePersonalizedAdvice("you should buy BTC now")).toBe(true);
    expect(withHostDisclaimer("Tape is choppy.")).toMatch(/not financial advice/i);
  });
});

describe("paper performance insights", () => {
  it("calculates gross results, averages, best/worst fill, and the current streak", () => {
    const account = emptyPaperAccount({ token: "tokentokentokentoken", handle: "guest" });
    account.history = [
      { id: "a", symbol: "BTC", side: "short", qty: 1, price: 100, pnl: 20, reason: "close", createdAt: 1 },
      { id: "b", symbol: "ETH", side: "short", qty: 1, price: 100, pnl: -10, reason: "close", createdAt: 2 },
      { id: "c", symbol: "SOL", side: "short", qty: 1, price: 100, pnl: 30, reason: "take-profit", createdAt: 3 },
      { id: "d", symbol: "DOGE", side: "short", qty: 1, price: 100, pnl: 10, reason: "stop-loss", createdAt: 4 },
    ];
    expect(paperPerformanceInsights(account)).toEqual({
      grossProfit: 60,
      grossLoss: 10,
      profitFactor: 6,
      averageWin: 20,
      averageLoss: -10,
      bestTrade: 30,
      worstTrade: -10,
      currentStreak: { kind: "win", count: 2 },
      sampleSize: 4,
    });
  });

  it("does not invent a profit factor or streak when there are no closed results", () => {
    const account = emptyPaperAccount({ token: "tokentokentokentoken", handle: "guest" });
    expect(paperPerformanceInsights(account)).toMatchObject({
      profitFactor: null,
      averageWin: null,
      averageLoss: null,
      bestTrade: null,
      worstTrade: null,
      currentStreak: { kind: "none", count: 0 },
      sampleSize: 0,
    });
  });
});
