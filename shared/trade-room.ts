import { COMMUNITY_CAUSES } from "./good-karma";
import { SKY444T_TOKEN } from "./sky444t-treasury";

export const TRADE_ROOM_PATH = "/trade-room";
export const TRADE_ROOM_DISCLAIMER = "Paper trading for education & fun — not financial advice.";
export const TRADING_FOOTER_DISCLAIMER =
  "Educational and simulated trading only. Not financial advice. Skycoin4444 is not a broker, exchange or investment adviser.";
export const SIMULATED_BADGE = "SIMULATED";
export const TRADE_ROOM_STARTING_CASH = 10_000;
export const TRADE_ROOM_HOST_NAME = "Sky Trader";
export const TRADE_ROOM_MAX_QTY = 1_000_000;
export const TRADE_ROOM_CHAT_MAX = 240;
export const TRADE_ROOM_HANDLE_MAX = 24;

export const TRADE_ROOM_SYMBOLS = ["SKY444T", "BTC", "ETH", "SOL", "DOGE", "TRUMP"] as const;
export type TradeSymbol = string;

export const TRADE_ROOM_ASSETS: Record<TradeSymbol, {
  symbol: TradeSymbol;
  name: string;
  geckoId: string | null;
  cmcId: number | null;
  modeled: boolean;
  quoteLabel: string;
}> = {
  SKY444T: {
    symbol: "SKY444T",
    name: "SKY444T",
    geckoId: null,
    cmcId: null,
    modeled: true,
    quoteLabel: "modeled testnet utility credit",
  },
  BTC: { symbol: "BTC", name: "Bitcoin", geckoId: "bitcoin", cmcId: 1, modeled: false, quoteLabel: "CoinGecko public quote" },
  ETH: { symbol: "ETH", name: "Ethereum", geckoId: "ethereum", cmcId: 1027, modeled: false, quoteLabel: "CoinGecko public quote" },
  SOL: { symbol: "SOL", name: "Solana", geckoId: "solana", cmcId: 5426, modeled: false, quoteLabel: "CoinGecko public quote" },
  DOGE: { symbol: "DOGE", name: "Dogecoin", geckoId: "dogecoin", cmcId: 74, modeled: false, quoteLabel: "CoinGecko public quote" },
  TRUMP: { symbol: "TRUMP", name: "Official Trump", geckoId: "official-trump", cmcId: 35336, modeled: false, quoteLabel: "CoinGecko public quote" },
};

export const TRADE_ROOM_INTERVALS = ["1m", "5m", "1h"] as const;
export type TradeInterval = (typeof TRADE_ROOM_INTERVALS)[number];

export const TRADE_ROOM_REACTIONS = ["🔥", "😂", "👀", "🚀", "💀", "👏"] as const;
export type TradeReaction = (typeof TRADE_ROOM_REACTIONS)[number];

export const TRADE_ROOM_BADGES = [
  { id: "first-fill", label: "First Fill", hint: "Closed a paper trade" },
  { id: "green-day", label: "Green Day", hint: "Finished a UTC day with paper profit" },
  { id: "risk-rails", label: "Risk Rails", hint: "Used a stop-loss or take-profit" },
  { id: "copy-desk", label: "Copy Desk", hint: "Copied a room paper trade" },
  { id: "week-crown", label: "Week Crown", hint: "Led the weekly paper P&L board" },
] as const;

export type TradeBadgeId = (typeof TRADE_ROOM_BADGES)[number]["id"];

export type TradeSide = "long" | "short";
export type TradeOrderType = "market" | "limit" | "stop";
export type TradeOrderStatus = "open" | "filled" | "cancelled";

export type PaperPosition = {
  id: string;
  symbol: TradeSymbol;
  side: TradeSide;
  qty: number;
  entry: number;
  stopLoss: number | null;
  takeProfit: number | null;
  openedAt: number;
};

export type PaperOrder = {
  id: string;
  symbol: TradeSymbol;
  side: TradeSide;
  type: TradeOrderType;
  qty: number;
  limitPrice: number | null;
  stopPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  status: TradeOrderStatus;
  createdAt: number;
};

export type PaperFill = {
  id: string;
  symbol: TradeSymbol;
  side: TradeSide;
  qty: number;
  price: number;
  pnl: number;
  reason: "market" | "limit" | "stop" | "stop-loss" | "take-profit" | "close" | "copy";
  createdAt: number;
};

export type PaperAccount = {
  token: string;
  handle: string;
  userId: number | null;
  cash: number;
  startingCash: number;
  positions: PaperPosition[];
  orders: PaperOrder[];
  history: PaperFill[];
  realizedPnl: number;
  dayPnl: number;
  weekPnl: number;
  dayStamp: string;
  weekStamp: string;
  badges: TradeBadgeId[];
  copiedTradeIds: string[];
  watchlist: string[];
  customSymbols: string[];
  alerts: Array<{ id: string; symbol: string; direction: "above" | "below"; price: number; triggered: boolean }>;
  updatedAt: number;
};

export type TradeQuote = {
  symbol: TradeSymbol;
  name: string;
  price: number | null;
  change24h: number | null;
  volume: number | null;
  high24h: number | null;
  low24h: number | null;
  modeled: boolean;
  source: string;
  quoteLabel: string;
  delayLabel: string;
  assetClass: string;
  stale: boolean;
};

export type TradeCandle = {
  t: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type RoomChatMessage = {
  id: string;
  handle: string;
  body: string;
  kind: "chat" | "trade" | "host" | "system";
  tradeId?: string;
  createdAt: number;
  reactions: Record<string, number>;
};

export type LeaderboardRow = {
  rank: number;
  handle: string;
  pnl: number;
  badges: TradeBadgeId[];
};

export function isTradeSymbol(value: string): value is TradeSymbol {
  return /^[A-Z0-9]{2,12}$/.test(value);
}

export function utcDayStamp(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function utcWeekStamp(date = new Date()): string {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - day + 1);
  return copy.toISOString().slice(0, 10);
}

export function modeledSky444tPrice(now = Date.now()): number {
  const minutes = now / 60_000;
  const wobble = 0.012 * Math.sin(minutes / 7) + 0.006 * Math.sin(minutes / 2.3);
  return roundPrice(SKY444T_TOKEN.utilityCreditUsd * (1 + wobble));
}

export function modeledSky444tCandles(interval: TradeInterval, now = Date.now(), count = 48): TradeCandle[] {
  const step = intervalMs(interval);
  const candles: TradeCandle[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const t = now - i * step;
    const open = modeledSky444tPrice(t);
    const close = modeledSky444tPrice(t + step * 0.92);
    const high = Math.max(open, close) * 1.004;
    const low = Math.min(open, close) * 0.996;
    candles.push({
      t,
      open: roundPrice(open),
      high: roundPrice(high),
      low: roundPrice(low),
      close: roundPrice(close),
      volume: Math.round(800 + 220 * Math.abs(Math.sin(t / 90_000))),
    });
  }
  return candles;
}

export function intervalMs(interval: TradeInterval): number {
  if (interval === "1m") return 60_000;
  if (interval === "5m") return 5 * 60_000;
  return 60 * 60_000;
}

export function roundPrice(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value >= 100) return Math.round(value * 100) / 100;
  if (value >= 1) return Math.round(value * 10_000) / 10_000;
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function roundCash(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value === 0) return "$0.00";
  if (Math.abs(value) >= 1000) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  if (Math.abs(value) >= 1) return `$${value.toFixed(2)}`;
  if (Math.abs(value) >= 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(6)}`;
}

export function formatPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function emptyPaperAccount(input: { token: string; handle: string; userId?: number | null; now?: number }): PaperAccount {
  const now = input.now ?? Date.now();
  const date = new Date(now);
  return {
    token: input.token,
    handle: input.handle,
    userId: input.userId ?? null,
    cash: TRADE_ROOM_STARTING_CASH,
    startingCash: TRADE_ROOM_STARTING_CASH,
    positions: [],
    orders: [],
    history: [],
    realizedPnl: 0,
    dayPnl: 0,
    weekPnl: 0,
    dayStamp: utcDayStamp(date),
    weekStamp: utcWeekStamp(date),
    badges: [],
    copiedTradeIds: [],
    watchlist: ["BTC", "ETH", "SOL", "DOGE", "TRUMP", "SPY", "EURUSD", "XAU"],
    customSymbols: [],
    alerts: [],
    updatedAt: now,
  };
}

export function markAccountToMarket(account: PaperAccount, prices: Partial<Record<TradeSymbol, number | null>>): {
  equity: number;
  unrealized: number;
} {
  let unrealized = 0;
  for (const position of account.positions) {
    const price = prices[position.symbol];
    if (price == null || !Number.isFinite(price)) continue;
    unrealized += positionPnl(position, price);
  }
  return { equity: roundCash(account.cash + reservedCash(account) + unrealized + openPositionCost(account)), unrealized: roundCash(unrealized) };
}

function reservedCash(account: PaperAccount): number {
  return account.orders
    .filter((order) => order.status === "open" && (order.limitPrice != null || order.stopPrice != null))
    .reduce((sum, order) => sum + order.qty * (order.limitPrice ?? order.stopPrice ?? 0), 0);
}

function openPositionCost(account: PaperAccount): number {
  return account.positions.reduce((sum, position) => sum + position.qty * position.entry, 0);
}

export function positionPnl(position: PaperPosition, price: number): number {
  const delta = position.side === "long" ? price - position.entry : position.entry - price;
  return roundCash(delta * position.qty);
}

export function refreshAccountWindows(account: PaperAccount, now = Date.now()): PaperAccount {
  const date = new Date(now);
  const dayStamp = utcDayStamp(date);
  const weekStamp = utcWeekStamp(date);
  if (account.dayStamp !== dayStamp) {
    account.dayPnl = 0;
    account.dayStamp = dayStamp;
  }
  if (account.weekStamp !== weekStamp) {
    account.weekPnl = 0;
    account.weekStamp = weekStamp;
  }
  return account;
}

export function resetPaperAccount(account: PaperAccount, now = Date.now()): PaperAccount {
  const next = emptyPaperAccount({ token: account.token, handle: account.handle, userId: account.userId, now });
  const resetFill: PaperFill = {
    id: `reset-${now}`,
    symbol: "SKY444T",
    side: "long",
    qty: 0,
    price: 0,
    pnl: 0,
    reason: "close",
    createdAt: now,
  };
  next.history = [resetFill, ...account.history].slice(0, 80);
  next.badges = [...account.badges];
  return next;
}

function grantBadge(account: PaperAccount, badge: TradeBadgeId) {
  if (!account.badges.includes(badge)) account.badges.push(badge);
}

function nextId(prefix: string, now: number): string {
  return `${prefix}-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function placePaperOrder(
  account: PaperAccount,
  input: {
    symbol: TradeSymbol;
    side: TradeSide;
    type: TradeOrderType;
    qty: number;
    limitPrice?: number | null;
    stopPrice?: number | null;
    stopLoss?: number | null;
    takeProfit?: number | null;
    copyOf?: string;
  },
  price: number,
  now = Date.now(),
): { ok: true; account: PaperAccount; fill?: PaperFill } | { ok: false; message: string } {
  refreshAccountWindows(account, now);
  const qty = Number(input.qty);
  if (!Number.isFinite(qty) || qty <= 0 || qty > TRADE_ROOM_MAX_QTY) {
    return { ok: false, message: "Quantity must be a positive paper size." };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, message: "No paper quote is available for that symbol yet." };
  }
  const stopLoss = sanitizeLevel(input.stopLoss);
  const takeProfit = sanitizeLevel(input.takeProfit);
  if (input.type === "limit" || input.type === "stop") {
    const trigger = Number(input.type === "limit" ? input.limitPrice : input.stopPrice);
    if (!Number.isFinite(trigger) || trigger <= 0) {
      return { ok: false, message: input.type === "limit" ? "Limit orders need a paper limit price." : "Stop orders need a paper stop price." };
    }
    const reserved = qty * trigger;
    if (account.cash < reserved) return { ok: false, message: "Not enough paper cash for that resting order." };
    account.cash = roundCash(account.cash - reserved);
    account.orders.unshift({
      id: nextId("ord", now),
      symbol: input.symbol,
      side: input.side,
      type: input.type,
      qty,
      limitPrice: input.type === "limit" ? trigger : null,
      stopPrice: input.type === "stop" ? trigger : null,
      stopLoss,
      takeProfit,
      status: "open",
      createdAt: now,
    });
    account.updatedAt = now;
    return { ok: true, account };
  }
  return fillOpen(account, {
    symbol: input.symbol,
    side: input.side,
    qty,
    price,
    stopLoss,
    takeProfit,
    reason: input.copyOf ? "copy" : "market",
    copyOf: input.copyOf,
    now,
  });
}

function sanitizeLevel(value: number | null | undefined): number | null {
  if (value == null || value === 0) return null;
  const next = Number(value);
  return Number.isFinite(next) && next > 0 ? next : null;
}

function fillOpen(
  account: PaperAccount,
  input: {
    symbol: TradeSymbol;
    side: TradeSide;
    qty: number;
    price: number;
    stopLoss: number | null;
    takeProfit: number | null;
    reason: PaperFill["reason"];
    copyOf?: string;
    now: number;
  },
): { ok: true; account: PaperAccount; fill: PaperFill } | { ok: false; message: string } {
  const cost = input.qty * input.price;
  if (account.cash < cost) return { ok: false, message: "Not enough paper cash for that order." };
  account.cash = roundCash(account.cash - cost);
  const existing = account.positions.find((row) => row.symbol === input.symbol && row.side === input.side);
  if (existing) {
    const totalQty = existing.qty + input.qty;
    existing.entry = roundPrice((existing.entry * existing.qty + input.price * input.qty) / totalQty);
    existing.qty = totalQty;
    existing.stopLoss = input.stopLoss ?? existing.stopLoss;
    existing.takeProfit = input.takeProfit ?? existing.takeProfit;
  } else {
    account.positions.push({
      id: nextId("pos", input.now),
      symbol: input.symbol,
      side: input.side,
      qty: input.qty,
      entry: input.price,
      stopLoss: input.stopLoss,
      takeProfit: input.takeProfit,
      openedAt: input.now,
    });
  }
  if (input.stopLoss || input.takeProfit) grantBadge(account, "risk-rails");
  if (input.copyOf) {
    grantBadge(account, "copy-desk");
    if (!account.copiedTradeIds.includes(input.copyOf)) account.copiedTradeIds.push(input.copyOf);
  }
  const fill: PaperFill = {
    id: nextId("fill", input.now),
    symbol: input.symbol,
    side: input.side,
    qty: input.qty,
    price: input.price,
    pnl: 0,
    reason: input.reason,
    createdAt: input.now,
  };
  account.history.unshift(fill);
  account.history = account.history.slice(0, 80);
  account.updatedAt = input.now;
  return { ok: true, account, fill };
}

export function closePaperPosition(
  account: PaperAccount,
  positionId: string,
  price: number,
  reason: PaperFill["reason"] = "close",
  now = Date.now(),
): { ok: true; account: PaperAccount; fill: PaperFill } | { ok: false; message: string } {
  refreshAccountWindows(account, now);
  const index = account.positions.findIndex((row) => row.id === positionId);
  if (index < 0) return { ok: false, message: "That paper position is already closed." };
  if (!Number.isFinite(price) || price <= 0) return { ok: false, message: "No paper quote is available to close." };
  const position = account.positions[index]!;
  const pnl = positionPnl(position, price);
  account.cash = roundCash(account.cash + position.qty * position.entry + pnl);
  account.positions.splice(index, 1);
  account.realizedPnl = roundCash(account.realizedPnl + pnl);
  account.dayPnl = roundCash(account.dayPnl + pnl);
  account.weekPnl = roundCash(account.weekPnl + pnl);
  grantBadge(account, "first-fill");
  if (account.dayPnl > 0) grantBadge(account, "green-day");
  const fill: PaperFill = {
    id: nextId("fill", now),
    symbol: position.symbol,
    side: position.side === "long" ? "short" : "long",
    qty: position.qty,
    price,
    pnl,
    reason,
    createdAt: now,
  };
  account.history.unshift(fill);
  account.history = account.history.slice(0, 80);
  account.updatedAt = now;
  return { ok: true, account, fill };
}

export function cancelPaperOrder(account: PaperAccount, orderId: string, now = Date.now()): { ok: true; account: PaperAccount } | { ok: false; message: string } {
  const order = account.orders.find((row) => row.id === orderId && row.status === "open");
  if (!order) return { ok: false, message: "That paper order is not open." };
  order.status = "cancelled";
  const reserved = order.limitPrice ?? order.stopPrice;
  if (reserved) account.cash = roundCash(account.cash + order.qty * reserved);
  account.updatedAt = now;
  return { ok: true, account };
}

export function matchPaperAccount(
  account: PaperAccount,
  prices: Partial<Record<TradeSymbol, number | null>>,
  now = Date.now(),
): PaperFill[] {
  refreshAccountWindows(account, now);
  const fills: PaperFill[] = [];
  for (const order of account.orders.filter((row) => row.status === "open")) {
    const price = prices[order.symbol];
    if (price == null) continue;
    const trigger = order.type === "stop" ? order.stopPrice : order.limitPrice;
    if (trigger == null) continue;
    const hit = order.type === "stop"
      ? (order.side === "long" ? price >= trigger : price <= trigger)
      : (order.side === "long" ? price <= trigger : price >= trigger);
    if (!hit) continue;
    order.status = "filled";
    account.cash = roundCash(account.cash + order.qty * trigger);
    const filled = fillOpen(account, {
      symbol: order.symbol,
      side: order.side,
      qty: order.qty,
      price,
      stopLoss: order.stopLoss,
      takeProfit: order.takeProfit,
      reason: order.type === "stop" ? "stop" : "limit",
      now,
    });
    if (filled.ok) fills.push(filled.fill);
  }
  for (const position of [...account.positions]) {
    const price = prices[position.symbol];
    if (price == null) continue;
    const stopHit = position.stopLoss != null && (position.side === "long" ? price <= position.stopLoss : price >= position.stopLoss);
    const takeHit = position.takeProfit != null && (position.side === "long" ? price >= position.takeProfit : price <= position.takeProfit);
    if (!stopHit && !takeHit) continue;
    const closed = closePaperPosition(account, position.id, price, stopHit ? "stop-loss" : "take-profit", now);
    if (closed.ok) fills.push(closed.fill);
  }
  return fills;
}

export function sanitizeChatBody(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, TRADE_ROOM_CHAT_MAX);
}

export function sanitizeHandle(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_ -]/g, "").trim().slice(0, TRADE_ROOM_HANDLE_MAX);
  return cleaned || fallback;
}

const ADVICE_PATTERNS = [
  /\byou should (buy|sell|long|short)\b/i,
  /\bbuy (btc|eth|sol|doge|trump|sky444t) now\b/i,
  /\bguaranteed (profit|returns?)\b/i,
  /\bthis is financial advice\b/i,
];

export function looksLikePersonalizedAdvice(text: string): boolean {
  return ADVICE_PATTERNS.some((pattern) => pattern.test(text));
}

export function withHostDisclaimer(text: string): string {
  const trimmed = text.trim();
  if (/not financial advice/i.test(trimmed)) return trimmed;
  return `${trimmed} Paper talk only — not financial advice.`;
}

export const TRADE_ROOM_CHARITY_CAUSES = COMMUNITY_CAUSES;

export function paperPerformanceReport(account: PaperAccount): {
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  realizedPnl: number;
  maxDrawdown: number;
} {
  const closed = account.history.filter((fill) => fill.reason === "close" || fill.reason === "stop-loss" || fill.reason === "take-profit" || fill.pnl !== 0);
  const scored = closed.filter((fill) => fill.qty > 0);
  const wins = scored.filter((fill) => fill.pnl > 0).length;
  const losses = scored.filter((fill) => fill.pnl < 0).length;
  let equity = account.startingCash;
  let peak = equity;
  let maxDrawdown = 0;
  for (const fill of [...scored].reverse()) {
    equity += fill.pnl;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, peak - equity);
  }
  return {
    trades: scored.length,
    wins,
    losses,
    winRate: scored.length ? Math.round((wins / scored.length) * 1000) / 10 : 0,
    realizedPnl: account.realizedPnl,
    maxDrawdown: roundCash(maxDrawdown),
  };
}

export function paperPerformanceInsights(account: PaperAccount): {
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  averageWin: number | null;
  averageLoss: number | null;
  bestTrade: number | null;
  worstTrade: number | null;
  currentStreak: { kind: "win" | "loss" | "none"; count: number };
  sampleSize: number;
} {
  const scored = account.history
    .filter((fill) => fill.qty > 0 && (fill.reason === "close" || fill.reason === "stop-loss" || fill.reason === "take-profit" || fill.pnl !== 0))
    .sort((a, b) => a.createdAt - b.createdAt);
  const wins = scored.filter((fill) => fill.pnl > 0);
  const losses = scored.filter((fill) => fill.pnl < 0);
  const grossProfit = roundCash(wins.reduce((sum, fill) => sum + fill.pnl, 0));
  const grossLoss = roundCash(Math.abs(losses.reduce((sum, fill) => sum + fill.pnl, 0)));
  const latestOutcome = scored.at(-1)?.pnl ?? 0;
  const streakKind = latestOutcome > 0 ? "win" : latestOutcome < 0 ? "loss" : "none";
  let streakCount = 0;
  if (streakKind !== "none") {
    for (let index = scored.length - 1; index >= 0; index -= 1) {
      const pnl = scored[index]!.pnl;
      if ((streakKind === "win" && pnl <= 0) || (streakKind === "loss" && pnl >= 0)) break;
      streakCount += 1;
    }
  }
  return {
    grossProfit,
    grossLoss,
    profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : null,
    averageWin: wins.length ? roundCash(grossProfit / wins.length) : null,
    averageLoss: losses.length ? roundCash(-grossLoss / losses.length) : null,
    bestTrade: scored.length ? Math.max(...scored.map((fill) => fill.pnl)) : null,
    worstTrade: scored.length ? Math.min(...scored.map((fill) => fill.pnl)) : null,
    currentStreak: { kind: streakKind, count: streakCount },
    sampleSize: scored.length,
  };
}
