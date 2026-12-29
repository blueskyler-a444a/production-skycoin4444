const KEY = "sky-trade-room-v1";

export type TradeRoomCache = {
  token: string;
  handle: string;
  visitorId: string;
};

export function readTradeRoomCache(): TradeRoomCache | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TradeRoomCache;
    if (!parsed.token || parsed.token.length < 20) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeTradeRoomCache(next: TradeRoomCache) {
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function ensureVisitorId(): string {
  const cached = readTradeRoomCache();
  if (cached?.visitorId) return cached.visitorId;
  const visitorId = `v-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  return visitorId;
}
