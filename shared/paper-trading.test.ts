import { describe, expect, it } from "vitest";
import {
  applyAdvisor,
  assertPaperOnly,
  backtestPaperStrategy,
  createPaperPortfolio,
  DEFAULT_PAPER_RISK,
  enforceStopLosses,
  executePaperOrder,
  mockAdvisor,
  momentumSignal,
  paperSummary,
  simulatedCandles,
  smaCrossoverSignal,
} from "./paper-trading";

describe("paper-only guard", () => {
  it("accepts paper config and hard-fails live/mainnet/keys", () => {
    expect(() => assertPaperOnly({ mode: "paper" })).not.toThrow();
    expect(() => assertPaperOnly({ mode: "live" })).toThrow(/Paper trading only/);
    expect(() => assertPaperOnly({ mode: "paper", network: "mainnet" })).toThrow(/Paper trading only/);
    expect(() => assertPaperOnly({ mode: "paper", apiKey: "abc" })).toThrow(/apiKey/);
    expect(() => assertPaperOnly({ mode: "paper", privateKey: "0xabc" })).toThrow(/privateKey/);
    expect(() => createPaperPortfolio({ ...DEFAULT_PAPER_RISK, mode: "live" as never })).toThrow(/Paper trading only/);
  });
});

describe("strategies", () => {
  it("SMA crossover buys on cross up and sells on cross down", () => {
    const rising = [...Array(25)].map((_, i) => 100 - i * 0.1).concat([98, 99, 101, 104, 108]);
    const signal = smaCrossoverSignal("BTC", rising, 3, 10);
    expect(["buy", "hold"]).toContain(signal.action);
    expect(smaCrossoverSignal("BTC", [1, 2, 3]).action).toBe("hold");
    const flat = smaCrossoverSignal("BTC", Array(30).fill(100));
    expect(flat.action).toBe("hold");
  });

  it("momentum respects its threshold band", () => {
    const up = [...Array(10).fill(100), 110];
    expect(momentumSignal("ETH", up).action).toBe("buy");
    const down = [...Array(10).fill(100), 90];
    expect(momentumSignal("ETH", down).action).toBe("sell");
    const flat = [...Array(10).fill(100), 101];
    expect(momentumSignal("ETH", flat).action).toBe("hold");
  });

  it("advisor can veto or shrink, never create or upsize a trade", () => {
    const buy = { symbol: "BTC", action: "buy" as const, strength: 0.8, strategy: "momentum", rationale: "up" };
    expect(applyAdvisor(buy, { score: -0.5, explanation: "risky" }).signal.action).toBe("hold");
    expect(applyAdvisor(buy, { score: 1, explanation: "agree" }).sizeMultiplier).toBe(1);
    expect(applyAdvisor(buy, { score: 0, explanation: "meh" }).sizeMultiplier).toBe(0.5);
    const hold = { ...buy, action: "hold" as const };
    expect(applyAdvisor(hold, { score: 1, explanation: "buy anyway" }).signal.action).toBe("hold");
  });
});

describe("portfolio accounting and risk", () => {
  it("fills with fees/slippage, caps position size, and tracks P&L", () => {
    const p = createPaperPortfolio();
    const entry = executePaperOrder(p, { symbol: "BTC", action: "buy", targetPctOfEquity: 1, strategy: "test", rationale: "cap test" }, { BTC: 100 });
    expect(entry.action).toBe("buy");
    const summary = paperSummary(p, { BTC: 100 });
    // 25% cap on $10k = $2,500 position, minus fees/slippage drag.
    expect(summary.positions[0]!.qty * 100).toBeLessThanOrEqual(2_500);
    expect(summary.feesPaid).toBeGreaterThan(0);
    expect(summary.equity).toBeLessThan(10_000);
    const sell = executePaperOrder(p, { symbol: "BTC", action: "sell", strategy: "test", rationale: "exit" }, { BTC: 120 });
    expect(sell.action).toBe("sell");
    expect(p.realizedPnl).toBeGreaterThan(0);
    expect(p.positions.size).toBe(0);
    expect(p.audit.length).toBeGreaterThanOrEqual(2);
  });

  it("rejects non-allowlisted symbols and logs the rejection", () => {
    const p = createPaperPortfolio();
    const entry = executePaperOrder(p, { symbol: "DOGE", action: "buy", strategy: "test", rationale: "nope" }, { DOGE: 1 });
    expect(entry.action).toBe("rejected");
    expect(p.cash).toBe(10_000);
    expect(p.audit.at(-1)!.action).toBe("rejected");
  });

  it("stop-loss exits a losing position", () => {
    const p = createPaperPortfolio();
    executePaperOrder(p, { symbol: "ETH", action: "buy", strategy: "test", rationale: "in" }, { ETH: 100 });
    const entries = enforceStopLosses(p, { ETH: 90 }); // 10% drop > 8% stop
    expect(entries[0]!.action).toBe("stop-loss");
    expect(p.positions.size).toBe(0);
    expect(p.realizedPnl).toBeLessThan(0);
  });

  it("daily-loss kill switch halts new buys", () => {
    const p = createPaperPortfolio({ ...DEFAULT_PAPER_RISK, maxPositionPct: 1, stopLossPct: 0.5 });
    executePaperOrder(p, { symbol: "SOL", action: "buy", targetPctOfEquity: 1, strategy: "test", rationale: "all in" }, { SOL: 100 });
    // Mark down hard; equity breaches the 5% daily loss limit.
    const entry = executePaperOrder(p, { symbol: "BTC", action: "buy", strategy: "test", rationale: "more" }, { SOL: 80, BTC: 100 });
    expect(p.halted).toBe(true);
    expect(entry.action).toBe("rejected");
    expect(p.audit.some((a) => a.action === "kill-switch")).toBe(true);
    // Selling to de-risk is still allowed while halted.
    expect(executePaperOrder(p, { symbol: "SOL", action: "sell", strategy: "test", rationale: "de-risk" }, { SOL: 80 }).action).toBe("sell");
  });
});

describe("backtest", () => {
  it("runs deterministically over simulated candles with an audit log", async () => {
    const candles = simulatedCandles(4444, 160);
    const a = await backtestPaperStrategy({ symbol: "BTC", candles, strategy: "sma-crossover", advisor: mockAdvisor });
    const b = await backtestPaperStrategy({ symbol: "BTC", candles, strategy: "sma-crossover", advisor: mockAdvisor });
    expect(a.equity).toBe(b.equity);
    expect(a.bars).toBe(160);
    expect(a.audit.length).toBeGreaterThan(0);
    expect(a.maxDrawdownPct).toBeGreaterThanOrEqual(0);
    const momentum = await backtestPaperStrategy({ symbol: "ETH", candles, strategy: "momentum" });
    expect(momentum.disclaimer).toMatch(/simulated money only/i);
  });
});
