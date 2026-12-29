import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  TRADE_ROOM_CHARITY_CAUSES,
  TRADE_ROOM_REACTIONS,
  cancelPaperOrder,
  closePaperPosition,
  emptyPaperAccount,
  isTradeSymbol,
  markAccountToMarket,
  matchPaperAccount,
  paperPerformanceReport,
  placePaperOrder,
  refreshAccountWindows,
  resetPaperAccount,
  sanitizeChatBody,
  sanitizeHandle,
  utcWeekStamp,
  type PaperAccount,
  type PaperFill,
  type RoomChatMessage,
  type TradeBadgeId,
  type TradeOrderType,
  type TradeSide,
  type TradeSymbol,
} from "@shared/trade-room";
import {
  tradeRoomAccounts,
  tradeRoomCharityPicks,
  tradeRoomChat,
  tradeRoomPresence,
} from "../drizzle/schema-extended";
import { getDb } from "./db";
import { getCryptoOrderBook, getMarketNews, getTradeRoomPriceMap, getTradeRoomQuotes, getTradingCatalog, unusualTapeFlags } from "./shared-price-service";
import { answerHostQuestion, explainTradingTopic, getSharedHostCommentary, reactToRoomTrade } from "./trade-room-host";
import { createNotification } from "./db";
import { notificationPipeline } from "./realtime-engine";
import { normalizeUserSymbol } from "@shared/trading-center";

type PresenceRow = { visitorId: string; handle: string; lastSeen: number };

const memory = {
  accounts: new Map<string, PaperAccount>(),
  byUser: new Map<number, string>(),
  chat: [] as RoomChatMessage[],
  presence: new Map<string, PresenceRow>(),
  charityPick: null as { weekStamp: string; handle: string; causeId: string; causeName: string } | null,
};

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function guestHandle(token: string) {
  return `paper-${token.slice(0, 6)}`;
}

function hydrateAccount(account: PaperAccount): PaperAccount {
  account.watchlist ??= ["BTC", "ETH", "SOL"];
  account.customSymbols ??= [];
  account.alerts ??= [];
  return account;
}

function publicAccount(account: PaperAccount, prices: Partial<Record<TradeSymbol, number | null>>) {
  hydrateAccount(account);
  const marked = markAccountToMarket(account, prices);
  return {
    ...account,
    equity: marked.equity,
    unrealized: marked.unrealized,
    cash: account.cash,
    simulated: true,
    report: paperPerformanceReport(account),
  };
}

async function persistAccount(account: PaperAccount) {
  memory.accounts.set(account.token, account);
  if (account.userId) memory.byUser.set(account.userId, account.token);
  await withDb(async (db) => {
    const existing = await db.select().from(tradeRoomAccounts).where(eq(tradeRoomAccounts.token, account.token)).limit(1);
    const values = {
      token: account.token,
      userId: account.userId,
      handle: account.handle,
      stateJson: JSON.stringify(account),
      dayPnl: Math.round(account.dayPnl * 100),
      weekPnl: Math.round(account.weekPnl * 100),
      dayStamp: account.dayStamp,
      weekStamp: account.weekStamp,
      badgesJson: JSON.stringify(account.badges),
      updatedAt: new Date(account.updatedAt),
    };
    if (existing[0]) {
      await db.update(tradeRoomAccounts).set(values).where(eq(tradeRoomAccounts.token, account.token));
    } else {
      await db.insert(tradeRoomAccounts).values(values);
    }
    return true;
  }, false);
}

async function loadAccount(token: string): Promise<PaperAccount | null> {
  const cached = memory.accounts.get(token);
  if (cached) return hydrateAccount(cached);
  return withDb(async (db) => {
    const rows = await db.select().from(tradeRoomAccounts).where(eq(tradeRoomAccounts.token, token)).limit(1);
    const row = rows[0];
    if (!row) return null;
    const parsed = hydrateAccount(JSON.parse(row.stateJson) as PaperAccount);
    memory.accounts.set(parsed.token, parsed);
    if (parsed.userId) memory.byUser.set(parsed.userId, parsed.token);
    return parsed;
  }, null);
}

async function pushChat(message: RoomChatMessage) {
  memory.chat.push(message);
  if (memory.chat.length > 80) memory.chat.splice(0, memory.chat.length - 80);
  await withDb(async (db) => {
    await db.insert(tradeRoomChat).values({
      id: message.id,
      handle: message.handle,
      body: message.body,
      kind: message.kind,
      tradeId: message.tradeId ?? null,
      reactionsJson: JSON.stringify(message.reactions),
      createdAt: new Date(message.createdAt),
    });
    return true;
  }, false);
}

async function loadChat(): Promise<RoomChatMessage[]> {
  if (memory.chat.length > 0) return memory.chat.slice(-40);
  const rows = await withDb(async (db) => {
    return db.select().from(tradeRoomChat).orderBy(desc(tradeRoomChat.createdAt)).limit(40);
  }, []);
  const mapped = rows.reverse().map((row) => ({
    id: row.id,
    handle: row.handle,
    body: row.body,
    kind: row.kind as RoomChatMessage["kind"],
    tradeId: row.tradeId ?? undefined,
    createdAt: row.createdAt.getTime(),
    reactions: JSON.parse(row.reactionsJson || "{}") as Record<string, number>,
  }));
  memory.chat = mapped;
  return mapped.slice(-40);
}

function prunePresence(now = Date.now()) {
  for (const [id, row] of memory.presence) {
    if (now - row.lastSeen > 45_000) memory.presence.delete(id);
  }
}

async function matchAll(prices: Partial<Record<TradeSymbol, number | null>>) {
  for (const account of memory.accounts.values()) {
    const fills = matchPaperAccount(account, prices);
    if (fills.length > 0) await persistAccount(account);
  }
}

export async function startTradeRoomSession(input: {
  token?: string;
  handle?: string;
  userId?: number | null;
  userName?: string | null;
}) {
  const token = input.token && input.token.length >= 20 ? input.token : nanoid(32);
  let account = await loadAccount(token);
  if (!account && input.userId) {
    const existingToken = memory.byUser.get(input.userId);
    if (existingToken) account = await loadAccount(existingToken);
    if (!account) {
      account = await withDb(async (db) => {
        const rows = await db.select().from(tradeRoomAccounts).where(eq(tradeRoomAccounts.userId, input.userId!)).limit(1);
        if (!rows[0]) return null;
        const parsed = hydrateAccount(JSON.parse(rows[0].stateJson) as PaperAccount);
        memory.accounts.set(parsed.token, parsed);
        memory.byUser.set(input.userId!, parsed.token);
        return parsed;
      }, null);
    }
  }
  if (!account) {
    account = emptyPaperAccount({
      token,
      handle: sanitizeHandle(input.handle || input.userName || "", guestHandle(token)),
      userId: input.userId ?? null,
    });
  } else if (input.userId && !account.userId) {
    account.userId = input.userId;
    if (input.userName) account.handle = sanitizeHandle(input.userName, account.handle);
  }
  refreshAccountWindows(account);
  await persistAccount(account);
  const prices = await getTradeRoomPriceMap();
  await matchAll(prices);
  return { token: account.token, account: publicAccount(account, prices) };
}

export async function getTradeRoomAccount(token: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const prices = await getTradeRoomPriceMap();
  matchPaperAccount(account, prices);
  await persistAccount(account);
  return { success: true as const, account: publicAccount(account, prices) };
}

async function noteTrade(account: PaperAccount, fill: PaperFill | undefined, quotes: Awaited<ReturnType<typeof getTradeRoomQuotes>>["quotes"]) {
  if (!fill || fill.qty <= 0) return;
  await pushChat({
    id: nanoid(12),
    handle: account.handle,
    body: `${account.handle} paper ${fill.side} ${fill.qty} ${fill.symbol} @ ${fill.price}`,
    kind: "trade",
    tradeId: fill.id,
    createdAt: Date.now(),
    reactions: {},
  });
  await reactToRoomTrade({ handle: account.handle, symbol: fill.symbol, side: fill.side, quotes });
}

export async function placeTradeRoomOrder(input: {
  token: string;
  symbol: string;
  side: TradeSide;
  type: TradeOrderType;
  qty: number;
  limitPrice?: number | null;
  stopPrice?: number | null;
  stopLoss?: number | null;
  takeProfit?: number | null;
  copyOf?: string;
}) {
  const account = await loadAccount(input.token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  if (!isTradeSymbol(input.symbol)) return { success: false as const, message: "Unknown paper symbol." };
  const board = await getTradeRoomQuotes();
  const selectedQuote = board.quotes.find((quote) => quote.symbol === input.symbol);
  if (selectedQuote?.price == null || selectedQuote.stale || selectedQuote.modeled) {
    return { success: false as const, message: "A fresh paper quote is unavailable for that symbol. Try again when market data recovers." };
  }
  const price = selectedQuote.price;
  const result = placePaperOrder(account, { ...input, symbol: input.symbol }, price);
  if (!result.ok) return { success: false as const, message: result.message };
  await persistAccount(account);
  await noteTrade(account, result.fill, board.quotes);
  return { success: true as const, account: publicAccount(account, await getTradeRoomPriceMap()), fill: result.fill ?? null };
}

export async function closeTradeRoomPosition(token: string, positionId: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const position = account.positions.find((row) => row.id === positionId);
  if (!position) return { success: false as const, message: "That paper position is already closed." };
  const prices = await getTradeRoomPriceMap();
  const price = prices[position.symbol];
  if (price == null) return { success: false as const, message: "No paper quote is available to close." };
  const result = closePaperPosition(account, positionId, price);
  if (!result.ok) return { success: false as const, message: result.message };
  await persistAccount(account);
  return { success: true as const, account: publicAccount(account, prices), fill: result.fill };
}

export async function cancelTradeRoomOrder(token: string, orderId: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const result = cancelPaperOrder(account, orderId);
  if (!result.ok) return { success: false as const, message: result.message };
  await persistAccount(account);
  return { success: true as const, account: publicAccount(account, await getTradeRoomPriceMap()) };
}

export async function resetTradeRoomAccount(token: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const next = resetPaperAccount(account);
  memory.accounts.delete(account.token);
  await persistAccount(next);
  return { success: true as const, account: publicAccount(next, await getTradeRoomPriceMap()) };
}

export async function heartbeatTradeRoom(visitorId: string, handle: string) {
  const now = Date.now();
  memory.presence.set(visitorId, { visitorId, handle, lastSeen: now });
  prunePresence(now);
  await withDb(async (db) => {
    const existing = await db.select().from(tradeRoomPresence).where(eq(tradeRoomPresence.visitorId, visitorId)).limit(1);
    if (existing[0]) {
      await db.update(tradeRoomPresence).set({ handle, lastSeen: new Date(now) }).where(eq(tradeRoomPresence.visitorId, visitorId));
    } else {
      await db.insert(tradeRoomPresence).values({ visitorId, handle, lastSeen: new Date(now) });
    }
    return true;
  }, false);
  return { presence: memory.presence.size };
}

export async function sendTradeRoomChat(token: string, body: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const text = sanitizeChatBody(body);
  if (!text) return { success: false as const, message: "Type a short room message." };
  await pushChat({
    id: nanoid(12),
    handle: account.handle,
    body: text,
    kind: "chat",
    createdAt: Date.now(),
    reactions: {},
  });
  return { success: true as const };
}

export async function reactTradeRoomChat(messageId: string, emoji: string) {
  if (!(TRADE_ROOM_REACTIONS as readonly string[]).includes(emoji)) {
    return { success: false as const, message: "That reaction is not in the room set." };
  }
  const chat = await loadChat();
  const message = chat.find((row) => row.id === messageId) ?? memory.chat.find((row) => row.id === messageId);
  if (!message) return { success: false as const, message: "That room message is gone." };
  message.reactions[emoji] = (message.reactions[emoji] ?? 0) + 1;
  await withDb(async (db) => {
    await db.update(tradeRoomChat).set({ reactionsJson: JSON.stringify(message.reactions) }).where(eq(tradeRoomChat.id, messageId));
    return true;
  }, false);
  return { success: true as const, reactions: message.reactions };
}

export async function copyTradeRoomFill(token: string, tradeId: string) {
  const fill = [...memory.accounts.values()].flatMap((account) => account.history).find((row) => row.id === tradeId);
  if (!fill || fill.qty <= 0) return { success: false as const, message: "That paper trade is no longer copyable." };
  const opening = fill.reason === "market" || fill.reason === "limit" || fill.reason === "copy";
  return placeTradeRoomOrder({
    token,
    symbol: fill.symbol,
    side: opening ? fill.side : fill.side === "long" ? "short" : "long",
    type: "market",
    qty: fill.qty,
    copyOf: fill.id,
  });
}

export async function getTradeRoomLeaderboard(period: "day" | "week") {
  const prices = await getTradeRoomPriceMap();
  const rows = [...memory.accounts.values()].map((account) => {
    refreshAccountWindows(account);
    const marked = markAccountToMarket(account, prices);
    const pnl = period === "day" ? account.dayPnl + marked.unrealized : account.weekPnl + marked.unrealized;
    return { handle: account.handle, pnl, badges: account.badges };
  });
  const dbRows = await withDb(async (db) => db.select().from(tradeRoomAccounts).limit(80), []);
  for (const row of dbRows) {
    if (rows.some((item) => item.handle === row.handle)) continue;
    rows.push({
      handle: row.handle,
      pnl: (period === "day" ? row.dayPnl : row.weekPnl) / 100,
      badges: JSON.parse(row.badgesJson || "[]") as TradeBadgeId[],
    });
  }
  rows.sort((a, b) => b.pnl - a.pnl);
  return {
    period,
    rows: rows.slice(0, 12).map((row, index) => ({ rank: index + 1, ...row })),
  };
}

export async function getTradeRoomCharitySpotlight() {
  const weekStamp = utcWeekStamp();
  if (memory.charityPick?.weekStamp === weekStamp) return memory.charityPick;
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(tradeRoomCharityPicks).where(eq(tradeRoomCharityPicks.weekStamp, weekStamp)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (stored) {
    memory.charityPick = { weekStamp, handle: stored.handle, causeId: stored.causeId, causeName: stored.causeName };
    return memory.charityPick;
  }
  return { weekStamp, handle: null, causeId: null, causeName: null, causes: TRADE_ROOM_CHARITY_CAUSES };
}

export async function pickTradeRoomCharity(token: string, causeId: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const board = await getTradeRoomLeaderboard("week");
  if (board.rows[0]?.handle !== account.handle) {
    return { success: false as const, message: "This week's top paper trader picks the charity spotlight." };
  }
  const cause = TRADE_ROOM_CHARITY_CAUSES.find((item) => item.id === causeId);
  if (!cause) return { success: false as const, message: "Pick a listed community cause." };
  const weekStamp = utcWeekStamp();
  memory.charityPick = { weekStamp, handle: account.handle, causeId: cause.id, causeName: cause.name };
  if (!account.badges.includes("week-crown")) account.badges.push("week-crown");
  await persistAccount(account);
  await withDb(async (db) => {
    await db.insert(tradeRoomCharityPicks).values({
      weekStamp,
      handle: account.handle,
      causeId: cause.id,
      causeName: cause.name,
      createdAt: new Date(),
    });
    return true;
  }, false);
  return { success: true as const, pick: memory.charityPick };
}

export async function getTradeRoomSnapshot(token?: string) {
  const account = token ? await loadAccount(token) : null;
  const extra = account ? [...account.customSymbols, ...account.watchlist] : [];
  const board = await getTradeRoomQuotes(Date.now(), extra);
  const prices = Object.fromEntries(board.quotes.map((quote) => [quote.symbol, quote.price])) as Partial<Record<TradeSymbol, number | null>>;
  await matchAll(prices);
  prunePresence();
  if (account) {
    matchPaperAccount(account, prices);
    await checkAccountAlerts(account, prices);
    await persistAccount(account);
  }
  const host = await getSharedHostCommentary(board.quotes);
  const chat = await loadChat();
  return {
    board,
    host,
    chat,
    presence: memory.presence.size,
    account: account ? publicAccount(account, prices) : null,
    dayBoard: await getTradeRoomLeaderboard("day"),
    weekBoard: await getTradeRoomLeaderboard("week"),
    charity: await getTradeRoomCharitySpotlight(),
    news: await getMarketNews(),
    flags: unusualTapeFlags(board.quotes),
    catalog: await getTradingCatalog(),
  };
}

async function checkAccountAlerts(account: PaperAccount, prices: Partial<Record<string, number | null>>) {
  for (const alert of account.alerts) {
    if (alert.triggered) continue;
    const price = prices[alert.symbol];
    if (price == null) continue;
    const hit = alert.direction === "above" ? price >= alert.price : price <= alert.price;
    if (!hit) continue;
    alert.triggered = true;
    if (account.userId) {
      const title = `Paper alert: ${alert.symbol}`;
      const body = `${alert.symbol} moved ${alert.direction} ${alert.price}. Simulated desk only — not financial advice.`;
      await createNotification({ userId: account.userId, type: "system", title, message: body, actionUrl: "/trade-room" });
      await notificationPipeline.send(account.userId, "system", title, body, { actionUrl: "/trade-room" });
    }
  }
}

export async function updateTradeRoomWatchlist(token: string, symbol: string, action: "add" | "remove") {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const next = normalizeUserSymbol(symbol);
  if (!next) return { success: false as const, message: "Enter a symbol." };
  if (action === "add" && !account.watchlist.includes(next)) account.watchlist.push(next);
  if (action === "remove") account.watchlist = account.watchlist.filter((item) => item !== next);
  await persistAccount(account);
  return { success: true as const, watchlist: account.watchlist };
}

export async function addTradeRoomCustomSymbol(token: string, symbol: string) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  const next = normalizeUserSymbol(symbol);
  if (!next) return { success: false as const, message: "Enter a ticker." };
  if (!account.customSymbols.includes(next)) account.customSymbols.push(next);
  if (!account.watchlist.includes(next)) account.watchlist.push(next);
  await persistAccount(account);
  return { success: true as const, customSymbols: account.customSymbols };
}

export async function addTradeRoomAlert(token: string, symbol: string, direction: "above" | "below", price: number) {
  const account = await loadAccount(token);
  if (!account) return { success: false as const, message: "Paper session expired. Refresh the room." };
  account.alerts.unshift({ id: nanoid(10), symbol: normalizeUserSymbol(symbol), direction, price, triggered: false });
  account.alerts = account.alerts.slice(0, 20);
  await persistAccount(account);
  return { success: true as const, alerts: account.alerts };
}

export async function getTradeRoomBook(symbol: string) {
  return getCryptoOrderBook(symbol);
}

export async function explainTradeRoomTopic(topic: string, visitorId: string) {
  const board = await getTradeRoomQuotes();
  const news = await getMarketNews();
  return explainTradingTopic({ topic, visitorId, quotes: board.quotes, news: news.items, flags: unusualTapeFlags(board.quotes) });
}

export async function askTradeRoomHost(visitorId: string, question: string) {
  if (/should i|what should i buy|invest|financial advice/i.test(question)) {
    return answerHostQuestion({ visitorId, question, quotes: [] });
  }
  const board = await getTradeRoomQuotes();
  return answerHostQuestion({ visitorId, question, quotes: board.quotes });
}

export function resetTradeRoomMemoryForTests() {
  memory.accounts.clear();
  memory.byUser.clear();
  memory.chat.length = 0;
  memory.presence.clear();
  memory.charityPick = null;
}
