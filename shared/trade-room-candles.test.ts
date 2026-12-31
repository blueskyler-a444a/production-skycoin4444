import { describe, expect, it } from "vitest";
import { isValidTradeCandle, type TradeCandle } from "./trade-room";

const validCandle: TradeCandle = {
  t: 1_767_000_000_000,
  open: 100,
  high: 110,
  low: 95,
  close: 105,
  volume: 12_345,
};

describe("isValidTradeCandle", () => {
  it("accepts a well-formed OHLCV candle", () => {
    expect(isValidTradeCandle(validCandle)).toBe(true);
  });

  it.each([
    ["non-finite timestamp", { ...validCandle, t: Number.NaN }],
    ["non-positive timestamp", { ...validCandle, t: 0 }],
    ["non-finite price", { ...validCandle, close: Number.POSITIVE_INFINITY }],
    ["non-positive price", { ...validCandle, open: 0 }],
    ["negative volume", { ...validCandle, volume: -1 }],
    ["high below open", { ...validCandle, high: 99 }],
    ["low above close", { ...validCandle, low: 106 }],
  ])("rejects %s", (_label, candle) => {
    expect(isValidTradeCandle(candle as TradeCandle)).toBe(false);
  });
});
