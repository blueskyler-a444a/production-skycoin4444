import { createHash } from "node:crypto";
import type { ClientRateLimitInfo, Options, Store } from "express-rate-limit";
import { sql } from "drizzle-orm";
import { getDb } from "../db";
import { log } from "./structured-log";

/**
 * Shared MySQL window store so rate limits survive process restarts and
 * multiple app instances. Falls back to the default memory store only when
 * the database is unavailable (local tests without DATABASE_URL).
 */
export function rateLimitBucketKey(prefix: string, key: string): string {
  if (!prefix || prefix.length > 126) throw new Error("Rate-limit prefix must contain 1–126 characters");
  const digest = createHash("sha256").update(key).digest("hex");
  return `${prefix}:${digest}`;
}

export function rateLimitWindowResult(
  row: { hit_count: number | string; window_start: Date | string } | undefined,
  now: number,
  windowMs: number,
): ClientRateLimitInfo {
  if (!Number.isSafeInteger(windowMs) || windowMs <= 0) {
    throw new Error("Rate-limit window must be a positive safe integer");
  }
  const totalHits = row ? Number(row.hit_count) : 1;
  if (!Number.isSafeInteger(totalHits) || totalHits < 1) {
    throw new Error("Persistent rate-limit hit count is invalid");
  }
  const windowStart = row == null ? now : new Date(row.window_start).getTime();
  if (!Number.isFinite(windowStart)) {
    throw new Error("Persistent rate-limit window timestamp is invalid");
  }
  return { totalHits, resetTime: new Date(windowStart + windowMs) };
}

export class MysqlRateLimitStore implements Store {
  windowMs = 60_000;
  prefix: string;
  private lastCleanupAt = 0;
  cleanupFailureCount = 0;

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  init(options: Options) {
    this.windowMs = options.windowMs;
  }

  private async cleanupExpiredRows(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, now: number): Promise<void> {
    const cleanupIntervalMs = 60 * 60 * 1000;
    const retentionSeconds = Math.ceil(Math.max(this.windowMs, 24 * 60 * 60 * 1000) / 1000);
    if (now - this.lastCleanupAt < cleanupIntervalMs) return;
    this.lastCleanupAt = now;
    try {
      await db.execute(sql`
        DELETE FROM rate_limit_windows
        WHERE LEFT(bucket_key, LENGTH(${this.prefix}) + 1) = CONCAT(${this.prefix}, ':')
          AND window_start < DATE_SUB(NOW(), INTERVAL ${retentionSeconds} SECOND)
      `);
    } catch (error) {
      this.cleanupFailureCount += 1;
      log("warn", "Rate-limit window cleanup failed; request counting will continue", {
        prefix: this.prefix,
        error: error instanceof Error ? error.message : "unknown error",
      });
    }
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const bucket = rateLimitBucketKey(this.prefix, key);
    const db = await getDb();
    const now = Date.now();
    if (!db) {
      // Never silently reset a persistent limiter to one hit: that would fail open.
      throw new Error("MySQL rate-limit store unavailable; refusing to allow an uncounted request");
    }
    await this.cleanupExpiredRows(db, now);
    await db.execute(sql`
      INSERT INTO rate_limit_windows (bucket_key, window_start, hit_count)
      VALUES (${bucket}, NOW(), 1)
      ON DUPLICATE KEY UPDATE
        hit_count = IF(window_start < DATE_SUB(NOW(), INTERVAL ${Math.ceil(this.windowMs / 1000)} SECOND), 1, hit_count + 1),
        window_start = IF(window_start < DATE_SUB(NOW(), INTERVAL ${Math.ceil(this.windowMs / 1000)} SECOND), NOW(), window_start)
    `);
    const [rows] = await db.execute(sql`
      SELECT hit_count, window_start FROM rate_limit_windows WHERE bucket_key = ${bucket} LIMIT 1
    `) as unknown as [Array<{ hit_count: number; window_start: Date | string }>];
    const row = Array.isArray(rows) ? rows[0] : undefined;
    return rateLimitWindowResult(row, now, this.windowMs);
  }

  async decrement(key: string): Promise<void> {
    const bucket = rateLimitBucketKey(this.prefix, key);
    const db = await getDb();
    if (!db) return;
    await db.execute(sql`
      UPDATE rate_limit_windows SET hit_count = GREATEST(hit_count - 1, 0) WHERE bucket_key = ${bucket}
    `);
  }

  async resetKey(key: string): Promise<void> {
    const bucket = rateLimitBucketKey(this.prefix, key);
    const db = await getDb();
    if (!db) return;
    await db.execute(sql`DELETE FROM rate_limit_windows WHERE bucket_key = ${bucket}`);
  }
}

export function mysqlRateLimitStore(prefix: string) {
  // Tests share one process and would otherwise exhaust durable windows.
  if (!process.env.DATABASE_URL || process.env.NODE_ENV === "test") return undefined;
  return new MysqlRateLimitStore(prefix);
}
