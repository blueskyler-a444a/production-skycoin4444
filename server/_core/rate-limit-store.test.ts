import { beforeEach, describe, expect, it, vi } from "vitest";
const { getDbMock } = vi.hoisted(() => ({ getDbMock: vi.fn() }));
vi.mock("../db", () => ({ getDb: getDbMock }));
import { MysqlRateLimitStore, mysqlRateLimitStore, rateLimitBucketKey } from "./rate-limit-store";

describe("MysqlRateLimitStore failure behavior", () => {
  it("hashes raw identity keys into bounded, stable database bucket keys", () => {
    const raw = "203.0.113.9:user@example.invalid";
    const bucket = rateLimitBucketKey("auth", raw);
    expect(bucket).toMatch(/^auth:[a-f0-9]{64}$/);
    expect(bucket).not.toContain("203.0.113.9");
    expect(bucket).not.toContain("user@example.invalid");
    expect(bucket).toBe(rateLimitBucketKey("auth", raw));
    expect(bucket).not.toBe(rateLimitBucketKey("auth", raw + "-other"));
    expect(bucket.length).toBeLessThanOrEqual(191);
  });
  it("rejects an empty or oversized rate-limit prefix", () => {
    expect(() => rateLimitBucketKey("", "identity")).toThrow(/prefix/);
    expect(() => rateLimitBucketKey("p".repeat(127), "identity")).toThrow(/prefix/);
  });
  beforeEach(() => getDbMock.mockReset());

  it("prunes old rows once per hour while preserving request counting", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T15:00:00.000Z"));
    try {
      let calls = 0;
      const execute = vi.fn().mockImplementation(async () => {
        calls += 1;
        if ([3, 5, 8].includes(calls)) {
          return [[{ hit_count: calls, window_start: new Date("2026-12-31T15:00:00.000Z") }], []];
        }
        return undefined;
      });
      getDbMock.mockResolvedValue({ execute });
      const store = new MysqlRateLimitStore("auth");
      store.windowMs = 60_000;
      const first = await store.increment("user-1");
      expect(first.totalHits).toBe(3);
      expect(execute).toHaveBeenCalledTimes(3);
      const second = await store.increment("user-1");
      expect(second.totalHits).toBe(5);
      expect(execute).toHaveBeenCalledTimes(5);
      vi.advanceTimersByTime(60 * 60 * 1000);
      await store.increment("user-1");
      expect(execute).toHaveBeenCalledTimes(8);
    } finally {
      vi.useRealTimers();
    }
  });

  it("rejects increments when the database is unavailable instead of failing open", async () => {
    getDbMock.mockResolvedValue(null);
    const store = new MysqlRateLimitStore("auth");
    await expect(store.increment("user-1")).rejects.toThrow(/refusing to allow an uncounted request/);
  });
  it("propagates database write failures so middleware can fail closed", async () => {
    const execute = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("connection lost"));
    getDbMock.mockResolvedValue({ execute });
    const store = new MysqlRateLimitStore("api");
    await expect(store.increment("user-2")).rejects.toThrow("connection lost");
    expect(execute).toHaveBeenCalledTimes(2);
  });
  it("does not create a persistent limiter unless production DB configuration exists", () => {
    const originalUrl = process.env.DATABASE_URL;
    const originalNodeEnv = process.env.NODE_ENV;
    try {
      delete process.env.DATABASE_URL;
      process.env.NODE_ENV = "production";
      expect(mysqlRateLimitStore("global")).toBeUndefined();
    } finally {
      if (originalUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = originalUrl;
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalNodeEnv;
    }
  });
});
