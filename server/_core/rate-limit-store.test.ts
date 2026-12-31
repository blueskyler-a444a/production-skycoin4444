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
  it("rejects increments when the database is unavailable instead of failing open", async () => {
    getDbMock.mockResolvedValue(null);
    const store = new MysqlRateLimitStore("auth");
    await expect(store.increment("user-1")).rejects.toThrow(/refusing to allow an uncounted request/);
  });
  it("propagates database write failures so middleware can fail closed", async () => {
    const execute = vi.fn().mockRejectedValue(new Error("connection lost"));
    getDbMock.mockResolvedValue({ execute });
    const store = new MysqlRateLimitStore("api");
    await expect(store.increment("user-2")).rejects.toThrow("connection lost");
    expect(execute).toHaveBeenCalledTimes(1);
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
