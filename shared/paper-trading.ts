/**
 * AI-assisted PAPER trading automation. Simulated money only.
 *
 * Hard safety contract:
 * - `assertPaperOnly` throws if a config asks for live/mainnet trading or
 *   carries anything that looks like a real exchange credential.
 * - The LLM advisor can explain, score, downgrade, or veto a rule-based
 *   signal. It can never create a trade from a hold, increase size beyond
 *   the risk-capped base size, or bypass any risk control: every order
 *   still passes through `executePaperOrder`, which enforces the allowlist,
 *   max position size, stop-loss, and daily-loss kill switch.
 * - Every decision (including rejections) is appended to an audit log.
 *
 * State is process-local / in-memory, like several other modules in this
 * repo. A future testnet stage would replace the simulated fill in
 * `executePaperOrder` with a testnet-only venue adapter behind the same
 * risk gate; live trading is intentionally not implemented.
 */

export const PAPER_TRADING_DISCLAIMER =
  "Paper trading automation with simulated money only. Not financial advice, not a broker or exchange. No real orders are placed.";

export type PaperCandle = { t: number; close: number };
export type SignalAction = "buy" | "sell" | "hold";

export type PaperSignal = {
  symbol: string;
  action: SignalAction;
  /** 0..1 conviction from the rule-based strategy. */
  strength: number;
  strategy: string;
  rationale: string;
};

export type AdvisorVerdict = {
  /** -1 (veto) .. 1 (agree). Negative vetoes; positive never upsizes. */
  score: number;
  explanation: string;
};

export interface PaperAdvisor {
  advise(signal: PaperSignal, context: { closes: number[] }): Promise<AdvisorVerdict>;
}

/** Deterministic advisor used when no LLM is configured. */
export const mockAdvisor: PaperAdvisor = {
  async advise(signal) {
    return {
      score: signal.action === "hold" ? 0 : 0.5,
      explanation: `Mock advisor: ${signal.strategy} signal (${signal.action}, strength ${signal.strength.toFixed(2)}) passes without LLM review.`,
    };
  },
};

export type PaperRiskConfig = {
  mode: "paper";
  startingCash: number;
  allowlist: string[];
  /** Max fraction of equity in one symbol, 0..1. */
  maxPositionPct: number;
  /** Fraction of day-start equity; breaching it halts new buys. */
  maxDailyLossPct: number;
  /** Fraction below average cost that triggers an automatic exit. */
  stopLossPct: number;
  feeBps: number;
  slippageBps: number;
};

export const DEFAULT_PAPER_RISK: PaperRiskConfig = {
  mode: "paper",
  startingCash: 10_000,
  allowlist: ["BTC", "ETH", "SOL", "SKY444T"],
  maxPositionPct: 0.25,
  maxDailyLossPct: 0.05,
  stopLossPct: 0.08,
  feeBps: 10,
  slippageBps: 5,
};

const FORBIDDEN_KEYS = ["apiKey", "apiSecret", "secret", "privateKey", "mnemonic", "seedPhrase", "exchangeKey"];

/** Hard-fail any attempt to configure this module for real trading. */
export function assertPaperOnly(config: Record<string, unknown>): void {
  if (config.mode !== "paper") {
    throw new Error(`Paper trading only: mode must be "paper", got ${JSON.stringify(config.mode ?? null)}`);
  }
  for (const key of FORBIDDEN_KEYS) {
    if (config[key]) throw new Error(`Paper trading only: refusing config containing ${key}`);
  }
  const venue = String(config.venue ?? config.network ?? "").toLowerCase();
  if (venue && !["paper", "simulated", "testnet", "sepolia"].includes(venue)) {
    throw new Error(`Paper trading only: refusing venue/network "${venue}"`);
  }
}

export function validateRiskConfig(config: PaperRiskConfig): PaperRiskConfig {
  assertPaperOnly(config as unknown as Record<string, unknown>);
  if (!(config.startingCash > 0)) throw new Error("startingCash must be positive");
  if (!config.allowlist.length) throw new Error("allowlist must not be empty");
  for (const [name, value] of [
    ["maxPositionPct", config.maxPositionPct],
    ["maxDailyLossPct", config.maxDailyLossPct],
    ["stopLossPct", config.stopLossPct],
  ] as const) {
    if (!(value > 0 && value <= 1)) throw new Error(`${name} must be in (0, 1]`);
  }
  if (config.feeBps < 0 || config.slippageBps < 0) throw new Error("fee/slippage bps must be non-negative");
  return { ...config, allowlist: config.allowlist.map((s) => s.toUpperCase()) };
}

/* ---------------- Strategies (transparent, rule-based) ---------------- */

function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  return values.slice(-period).reduce((a, b) => a + b, 0) / period;
}

export function smaCrossoverSignal(symbol: string, closes: number[], fast = 5, slow = 20): PaperSignal {
  const fastNow = sma(closes, fast);
  const slowNow = sma(closes, slow);
  const fastPrev = sma(closes.slice(0, -1), fast);
  const slowPrev = sma(closes.slice(0, -1), slow);
  if (fastNow === null || slowNow === null || fastPrev === null || slowPrev === null) {
    return { symbol, action: "hold", strength: 0, strategy: "sma-crossover", rationale: `Need ${slow + 1} closes, have ${closes.length}.` };
  }
  const spread = (fastNow - slowNow) / slowNow;
  const strength = Math.min(1, Math.abs(spread) * 20);
  if (fastPrev <= slowPrev && fastNow > slowNow) {
    return { symbol, action: "buy", strength, strategy: "sma-crossover", rationale: `SMA${fast} crossed above SMA${slow} (${fastNow.toFixed(2)} > ${slowNow.toFixed(2)}).` };
  }
  if (fastPrev >= slowPrev && fastNow < slowNow) {
    return { symbol, action: "sell", strength, strategy: "sma-crossover", rationale: `SMA${fast} crossed below SMA${slow} (${fastNow.toFixed(2)} < ${slowNow.toFixed(2)}).` };
  }
  return { symbol, action: "hold", strength: 0, strategy: "sma-crossover", rationale: `No crossover: SMA${fast}=${fastNow.toFixed(2)}, SMA${slow}=${slowNow.toFixed(2)}.` };
}

export function momentumSignal(symbol: string, closes: number[], lookback = 10, thresholdPct = 0.03): PaperSignal {
  if (closes.length <= lookback) {
    return { symbol, action: "hold", strength: 0, strategy: "momentum", rationale: `Need ${lookback + 1} closes, have ${closes.length}.` };
  }
  const past = closes[closes.length - 1 - lookback]!;
  const now = closes[closes.length - 1]!;
  const change = (now - past) / past;
  const strength = Math.min(1, Math.abs(change) / (thresholdPct * 3));
  if (change >= thresholdPct) {
    return { symbol, action: "buy", strength, strategy: "momentum", rationale: `Up ${(change * 100).toFixed(1)}% over ${lookback} bars.` };
  }
  if (change <= -thresholdPct) {
    return { symbol, action: "sell", strength, strategy: "momentum", rationale: `Down ${Math.abs(change * 100).toFixed(1)}% over ${lookback} bars.` };
  }
  return { symbol, action: "hold", strength: 0, strategy: "momentum", rationale: `Move of ${(change * 100).toFixed(1)}% is inside the ${(thresholdPct * 100).toFixed(1)}% band.` };
}

/**
 * Apply an advisor verdict. The advisor may veto (score < 0) or shrink size
 * (multiplier <= 1). It can never turn a hold into a trade or upsize.
 */
export function applyAdvisor(signal: PaperSignal, verdict: AdvisorVerdict): { signal: PaperSignal; sizeMultiplier: number } {
  const score = Math.max(-1, Math.min(1, verdict.score));
  if (signal.action === "hold" || score < 0) {
    return {
      signal: { ...signal, action: "hold", rationale: `${signal.rationale} Advisor: ${verdict.explanation}` },
      sizeMultiplier: 0,
    };
  }
  return {
    signal: { ...signal, rationale: `${signal.rationale} Advisor: ${verdict.explanation}` },
    sizeMultiplier: 0.5 + score / 2, // 0.5..1.0, never above the risk-capped base
  };
}

/* ---------------- Simulated portfolio ---------------- */

export type PaperPosition = { symbol: string; qty: number; avgCost: number };
export type AuditEntry = {
  at: number;
  symbol: string;
  action: SignalAction | "stop-loss" | "kill-switch" | "rejected";
  strategy: string;
  rationale: string;
  qty: number;
  price: number;
  fee: number;
  cashAfter: number;
  equityAfter: number;
};

export type PaperPortfolio = {
  config: PaperRiskConfig;
  cash: number;
  positions: Map<string, PaperPosition>;
  realizedPnl: number;
  feesPaid: number;
  dayStartEquity: number;
  peakEquity: number;
  maxDrawdownPct: number;
  halted: boolean;
  audit: AuditEntry[];
};

export function createPaperPortfolio(config: PaperRiskConfig = DEFAULT_PAPER_RISK): PaperPortfolio {
  const validated = validateRiskConfig(config);
  return {
    config: validated,
    cash: validated.startingCash,
    positions: new Map(),
    realizedPnl: 0,
    feesPaid: 0,
    dayStartEquity: validated.startingCash,
    peakEquity: validated.startingCash,
    maxDrawdownPct: 0,
    halted: false,
    audit: [],
  };
}

export function paperEquity(p: PaperPortfolio, prices: Record<string, number>): number {
  let equity = p.cash;
  for (const pos of p.positions.values()) equity += pos.qty * (prices[pos.symbol] ?? pos.avgCost);
  return equity;
}

function mark(p: PaperPortfolio, prices: Record<string, number>): number {
  const equity = paperEquity(p, prices);
  p.peakEquity = Math.max(p.peakEquity, equity);
  if (p.peakEquity > 0) p.maxDrawdownPct = Math.max(p.maxDrawdownPct, (p.peakEquity - equity) / p.peakEquity);
  if (!p.halted && equity <= p.dayStartEquity * (1 - p.config.maxDailyLossPct)) {
    p.halted = true;
    p.audit.push({
      at: Date.now(), symbol: "*", action: "kill-switch", strategy: "risk",
      rationale: `Daily loss limit hit: equity ${equity.toFixed(2)} vs day start ${p.dayStartEquity.toFixed(2)}. New buys halted.`,
      qty: 0, price: 0, fee: 0, cashAfter: p.cash, equityAfter: equity,
    });
  }
  return equity;
}

/**
 * Execute a simulated order through every risk gate. `targetPctOfEquity`
 * is the desired position size for buys; the max-position cap always wins.
 * Returns the audit entry (fills and rejections are both logged).
 */
export function executePaperOrder(
  p: PaperPortfolio,
  order: { symbol: string; action: "buy" | "sell"; targetPctOfEquity?: number; strategy: string; rationale: string },
  prices: Record<string, number>,
): AuditEntry {
  const symbol = order.symbol.toUpperCase();
  const price = prices[symbol];
  const equity = mark(p, prices);
  const reject = (reason: string): AuditEntry => {
    const entry: AuditEntry = {
      at: Date.now(), symbol, action: "rejected", strategy: order.strategy,
      rationale: `${reason} (${order.rationale})`, qty: 0, price: price ?? 0, fee: 0,
      cashAfter: p.cash, equityAfter: equity,
    };
    p.audit.push(entry);
    return entry;
  };
  if (!p.config.allowlist.includes(symbol)) return reject(`${symbol} is not on the allowlist.`);
  if (!price || !(price > 0)) return reject(`No valid simulated price for ${symbol}.`);

  const slip = p.config.slippageBps / 10_000;
  const feeRate = p.config.feeBps / 10_000;

  if (order.action === "buy") {
    if (p.halted) return reject("Kill switch is on (daily loss limit).");
    const fillPrice = price * (1 + slip);
    const existing = p.positions.get(symbol);
    const existingValue = existing ? existing.qty * price : 0;
    const capValue = equity * p.config.maxPositionPct;
    const targetValue = Math.min(equity * (order.targetPctOfEquity ?? p.config.maxPositionPct), capValue);
    const spend = Math.min(targetValue - existingValue, p.cash / (1 + feeRate));
    if (spend <= 0) return reject("Position already at cap or insufficient simulated cash.");
    const qty = spend / fillPrice;
    const fee = spend * feeRate;
    p.cash -= spend + fee;
    p.feesPaid += fee;
    const totalQty = (existing?.qty ?? 0) + qty;
    p.positions.set(symbol, {
      symbol, qty: totalQty,
      avgCost: existing ? (existing.avgCost * existing.qty + fillPrice * qty) / totalQty : fillPrice,
    });
    const entry: AuditEntry = {
      at: Date.now(), symbol, action: "buy", strategy: order.strategy, rationale: order.rationale,
      qty, price: fillPrice, fee, cashAfter: p.cash, equityAfter: mark(p, prices),
    };
    p.audit.push(entry);
    return entry;
  }

  const existing = p.positions.get(symbol);
  if (!existing || existing.qty <= 0) return reject(`No open simulated position in ${symbol} to sell.`);
  const fillPrice = price * (1 - slip);
  const proceeds = existing.qty * fillPrice;
  const fee = proceeds * feeRate;
  p.cash += proceeds - fee;
  p.feesPaid += fee;
  p.realizedPnl += (fillPrice - existing.avgCost) * existing.qty - fee;
  const qty = existing.qty;
  p.positions.delete(symbol);
  const entry: AuditEntry = {
    at: Date.now(), symbol, action: "sell", strategy: order.strategy, rationale: order.rationale,
    qty, price: fillPrice, fee, cashAfter: p.cash, equityAfter: mark(p, prices),
  };
  p.audit.push(entry);
  return entry;
}

/** Exit any position that breached its stop-loss. Returns audit entries. */
export function enforceStopLosses(p: PaperPortfolio, prices: Record<string, number>): AuditEntry[] {
  const entries: AuditEntry[] = [];
  for (const pos of [...p.positions.values()]) {
    const price = prices[pos.symbol];
    if (price && price <= pos.avgCost * (1 - p.config.stopLossPct)) {
      entries.push(executePaperOrder(p, {
        symbol: pos.symbol, action: "sell", strategy: "risk",
        rationale: `Stop-loss: ${price.toFixed(2)} is ${(p.config.stopLossPct * 100).toFixed(1)}%+ below avg cost ${pos.avgCost.toFixed(2)}.`,
      }, prices));
      const last = entries[entries.length - 1]!;
      if (last.action === "sell") last.action = "stop-loss";
    }
  }
  mark(p, prices);
  return entries;
}

export function paperSummary(p: PaperPortfolio, prices: Record<string, number>) {
  const equity = mark(p, prices);
  return {
    disclaimer: PAPER_TRADING_DISCLAIMER,
    cash: p.cash,
    equity,
    totalPnl: equity - p.config.startingCash,
    realizedPnl: p.realizedPnl,
    feesPaid: p.feesPaid,
    maxDrawdownPct: p.maxDrawdownPct,
    halted: p.halted,
    positions: [...p.positions.values()],
    auditEntries: p.audit.length,
  };
}

/* ---------------- Backtest + simulated series ---------------- */

/** Deterministic seeded price series for demos/tests (geometric walk). */
export function simulatedCandles(seed = 4444, bars = 120, startPrice = 100): PaperCandle[] {
  let state = seed >>> 0;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
  const candles: PaperCandle[] = [];
  let price = startPrice;
  for (let i = 0; i < bars; i += 1) {
    const drift = Math.sin(i / 18) * 0.004;
    price = Math.max(1, price * (1 + drift + (rand() - 0.48) * 0.03));
    candles.push({ t: i * 3_600_000, close: price });
  }
  return candles;
}

export type BacktestResult = ReturnType<typeof paperSummary> & { audit: AuditEntry[]; bars: number };

/**
 * Backtest one symbol. Signals use closes up to bar i and fill at bar i+1's
 * close (no lookahead). Advisor is optional; risk gates always apply.
 */
export async function backtestPaperStrategy(input: {
  symbol: string;
  candles: PaperCandle[];
  strategy: "sma-crossover" | "momentum";
  config?: PaperRiskConfig;
  advisor?: PaperAdvisor;
}): Promise<BacktestResult> {
  const symbol = input.symbol.toUpperCase();
  const portfolio = createPaperPortfolio(input.config ?? { ...DEFAULT_PAPER_RISK, allowlist: [symbol] });
  const closes = input.candles.map((c) => c.close);
  for (let i = 0; i < input.candles.length - 1; i += 1) {
    const history = closes.slice(0, i + 1);
    let signal = input.strategy === "momentum"
      ? momentumSignal(symbol, history)
      : smaCrossoverSignal(symbol, history);
    let sizeMultiplier = 1;
    if (input.advisor && signal.action !== "hold") {
      const verdict = await input.advisor.advise(signal, { closes: history });
      ({ signal, sizeMultiplier } = applyAdvisor(signal, verdict));
    }
    const fillPrices = { [symbol]: input.candles[i + 1]!.close };
    enforceStopLosses(portfolio, fillPrices);
    if (signal.action !== "hold") {
      executePaperOrder(portfolio, {
        symbol, action: signal.action, strategy: signal.strategy, rationale: signal.rationale,
        targetPctOfEquity: portfolio.config.maxPositionPct * Math.max(0.1, signal.strength) * sizeMultiplier,
      }, fillPrices);
    }
  }
  const last = input.candles[input.candles.length - 1];
  return { ...paperSummary(portfolio, last ? { [symbol]: last.close } : {}), audit: portfolio.audit, bars: input.candles.length };
}
