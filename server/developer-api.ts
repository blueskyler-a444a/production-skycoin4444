import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Express, Request, Response } from "express";
import { developerApiKeys, developerApiUsage, posts, charityCampaigns } from "../drizzle/schema";
import { DEVELOPER_API_RATE_LIMIT_PER_MINUTE, DEVELOPER_OPENAPI } from "@shared/developer-api";
import { listShopSellables } from "@shared/shop-checkout";
import { fetchLivePrices } from "./price-feed";
import { getDb } from "./db";

const memoryKeys = new Map<string, { id: number; userId: number; name: string; prefix: string; hash: string; revokedAt: number | null }>();
const memoryUsage: Array<{ keyId: number; path: string; status: number; createdAt: number }> = [];
const rateWindows = new Map<number, { count: number; resetAt: number }>();
let keySeq = 1;

export function hashDeveloperApiKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

export async function createDeveloperApiKey(userId: number, name: string) {
  const raw = `sk_dev_${randomBytes(24).toString("hex")}`;
  const prefix = raw.slice(0, 14);
  const hash = hashDeveloperApiKey(raw);
  const stored = await withDb(async (db) => {
    const result = await db.insert(developerApiKeys).values({
      userId,
      name: name.slice(0, 80),
      keyPrefix: prefix,
      keyHash: hash,
      createdAt: Date.now(),
    });
    const insertId = Number((result as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId ?? (result as { insertId?: number }).insertId ?? 0);
    return insertId;
  }, 0);
  const id = stored || keySeq++;
  memoryKeys.set(hash, { id, userId, name, prefix, hash, revokedAt: null });
  return { id, name, prefix, key: raw, createdAt: Date.now() };
}

export async function listDeveloperApiKeys(userId: number) {
  const stored = await withDb(async (db) => {
    return db.select().from(developerApiKeys).where(eq(developerApiKeys.userId, userId)).orderBy(desc(developerApiKeys.createdAt));
  }, []);
  if (stored.length > 0) {
    return stored.map((row) => ({
      id: row.id,
      name: row.name,
      prefix: row.keyPrefix,
      createdAt: row.createdAt,
      lastUsedAt: row.lastUsedAt,
      revoked: Boolean(row.revokedAt),
    }));
  }
  return [...memoryKeys.values()].filter((row) => row.userId === userId).map((row) => ({
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    createdAt: Date.now(),
    lastUsedAt: null,
    revoked: Boolean(row.revokedAt),
  }));
}

export async function revokeDeveloperApiKey(userId: number, id: number) {
  for (const row of memoryKeys.values()) {
    if (row.id === id && row.userId === userId) row.revokedAt = Date.now();
  }
  await withDb(async (db) => {
    await db.update(developerApiKeys).set({ revokedAt: Date.now() }).where(and(eq(developerApiKeys.id, id), eq(developerApiKeys.userId, userId)));
    return true;
  }, false);
  return { success: true };
}

export async function developerApiUsageStats(userId: number) {
  const keys = await listDeveloperApiKeys(userId);
  const ids = new Set(keys.map((key) => key.id));
  const stored = await withDb(async (db) => {
    return db.select().from(developerApiUsage).orderBy(desc(developerApiUsage.createdAt)).limit(200);
  }, memoryUsage);
  const rows = stored.filter((row) => ids.has(row.keyId));
  return {
    requestCount: rows.length,
    lastPath: rows[0]?.path ?? null,
    recent: rows.slice(0, 20),
  };
}

async function resolveKey(raw: string | undefined) {
  if (!raw) return null;
  const hash = hashDeveloperApiKey(raw);
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(developerApiKeys).where(eq(developerApiKeys.keyHash, hash)).limit(1);
    return rows[0] ?? null;
  }, null);
  const memory = memoryKeys.get(hash);
  const row = stored ?? memory;
  if (!row || row.revokedAt) return null;
  return { id: row.id, userId: "userId" in row ? row.userId : memory!.userId };
}

function takeRateLimit(keyId: number) {
  const current = rateWindows.get(keyId) ?? { count: 0, resetAt: Date.now() + 60_000 };
  if (current.resetAt <= Date.now()) {
    current.count = 0;
    current.resetAt = Date.now() + 60_000;
  }
  current.count += 1;
  rateWindows.set(keyId, current);
  return current.count <= DEVELOPER_API_RATE_LIMIT_PER_MINUTE;
}

async function recordUsage(keyId: number, path: string, status: number) {
  memoryUsage.unshift({ keyId, path, status, createdAt: Date.now() });
  await withDb(async (db) => {
    await db.insert(developerApiUsage).values({ keyId, path, status, createdAt: Date.now() });
    await db.update(developerApiKeys).set({ lastUsedAt: Date.now() }).where(eq(developerApiKeys.id, keyId));
    return true;
  }, false);
}

async function requireDeveloperKey(req: Request, res: Response) {
  const raw = String(req.headers["x-api-key"] ?? req.headers.authorization?.replace(/^Bearer\s+/i, "") ?? "");
  const key = await resolveKey(raw);
  if (!key) {
    res.status(401).json({ error: "Valid developer API key required." });
    return null;
  }
  if (!takeRateLimit(key.id)) {
    await recordUsage(key.id, req.path, 429);
    res.status(429).json({ error: "Developer API rate limit exceeded." });
    return null;
  }
  return key;
}

export function registerDeveloperApiRoutes(app: Express) {
  app.get("/api/v1/openapi.json", (_req, res) => {
    res.json(DEVELOPER_OPENAPI);
  });

  app.get("/api/v1/products", async (req, res) => {
    const key = await requireDeveloperKey(req, res);
    if (!key) return;
    const products = listShopSellables().map((item) => ({
      sku: item.sku,
      title: item.title,
      category: item.category,
      priceCents: item.retailPriceCents,
    }));
    await recordUsage(key.id, "/products", 200);
    res.json({ products });
  });

  app.get("/api/v1/tickers", async (req, res) => {
    const key = await requireDeveloperKey(req, res);
    if (!key) return;
    try {
      const prices = await fetchLivePrices();
      await recordUsage(key.id, "/tickers", 200);
      res.json({
        tickers: prices.map((row) => ({
          id: row.id,
          symbol: row.symbol,
          priceUsd: row.current_price,
          change24h: row.price_change_percentage_24h,
        })),
        disclaimer: "Market data only. TRUMP and DOGE, when listed, are independent external assets with no affiliation. Failed fetches never invent prices.",
      });
    } catch {
      await recordUsage(key.id, "/tickers", 200);
      res.json({ tickers: "n/a", disclaimer: "Live ticker fetch failed. No fallback prices were invented." });
    }
  });

  app.get("/api/v1/charity", async (req, res) => {
    const key = await requireDeveloperKey(req, res);
    if (!key) return;
    const totals = await withDb(async (db) => {
      const rows = await db.select({
        campaigns: sql<number>`count(*)`,
        raised: sql<number>`coalesce(sum(${charityCampaigns.raisedAmount}), 0)`,
      }).from(charityCampaigns);
      return rows[0] ?? { campaigns: 0, raised: 0 };
    }, null);
    await recordUsage(key.id, "/charity", 200);
    res.json({
      campaigns: totals ? Number(totals.campaigns) : "n/a",
      raisedAmount: totals ? Number(totals.raised) : "n/a",
    });
  });

  app.get("/api/v1/posts", async (req, res) => {
    const key = await requireDeveloperKey(req, res);
    if (!key) return;
    const rows = await withDb(async (db) => {
      return db.select({
        id: posts.id,
        content: posts.content,
        createdAt: posts.createdAt,
      }).from(posts).where(eq(posts.visibility, "public")).orderBy(desc(posts.createdAt)).limit(20);
    }, []);
    await recordUsage(key.id, "/posts", 200);
    res.json({ posts: rows });
  });
}

export function resetDeveloperApiMemoryForTests() {
  memoryKeys.clear();
  memoryUsage.length = 0;
  rateWindows.clear();
}
