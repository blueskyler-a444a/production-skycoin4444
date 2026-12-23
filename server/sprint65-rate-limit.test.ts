import { describe, expect, it } from "vitest";
import { rateLimiter } from "./scaling-config";

const endpoints = Object.keys(rateLimiter.configs);

describe("in-memory rate limiter enforcement", () => {
  it.each(endpoints)("allows the configured burst for %s and then blocks", (endpoint) => {
    const key = `sprint65-${endpoint}-${Date.now()}-${Math.random()}`;
    const config = rateLimiter.configs[endpoint]!;
    rateLimiter.reset(key, endpoint);

    const first = rateLimiter.check(key, endpoint);
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(config.maxRequests - 1);

    for (let i = 1; i < config.maxRequests; i += 1) {
      const result = rateLimiter.check(key, endpoint);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(config.maxRequests - 1 - i);
    }

    const blocked = rateLimiter.check(key, endpoint);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBe(config.blockDurationMs);

    const stillBlocked = rateLimiter.check(key, endpoint);
    expect(stillBlocked.allowed).toBe(false);
    expect(stillBlocked.remaining).toBe(0);

    rateLimiter.reset(key, endpoint);
    const afterReset = rateLimiter.check(key, endpoint);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(config.maxRequests - 1);
  });

  it.each(endpoints)("isolates keys on %s", (endpoint) => {
    const left = `sprint65-left-${endpoint}-${Math.random()}`;
    const right = `sprint65-right-${endpoint}-${Math.random()}`;
    rateLimiter.reset(left, endpoint);
    rateLimiter.reset(right, endpoint);
    expect(rateLimiter.check(left, endpoint).allowed).toBe(true);
    expect(rateLimiter.check(right, endpoint).remaining).toBe(rateLimiter.configs[endpoint]!.maxRequests - 1);
  });

  it("falls back to api:default for an unknown endpoint", () => {
    const key = `sprint65-unknown-${Math.random()}`;
    rateLimiter.reset(key, "api:does-not-exist");
    const result = rateLimiter.check(key, "api:does-not-exist");
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(rateLimiter.configs["api:default"]!.maxRequests - 1);
  });

  it("records a violation after more than ten hits on one window", () => {
    const key = `sprint65-violation-${Math.random()}`;
    rateLimiter.reset(key, "api:default");
    for (let i = 0; i < 11; i += 1) {
      expect(rateLimiter.check(key, "api:default").allowed).toBe(true);
    }
    const violation = rateLimiter.getViolations().find((item) => item.key === `api:default:${key}`);
    expect(violation?.count).toBeGreaterThan(10);
    expect(violation?.blocked).toBe(false);
  });

  it.each([
    ["api:auth", 10, 300_000],
    ["api:swap", 20, 300_000],
    ["api:stake", 10, 3_600_000],
    ["api:upload", 50, 3_600_000],
    ["api:ai.inference", 30, 120_000],
    ["ws:connect", 10, 300_000],
    ["ws:message", 20, 5_000],
    ["webhook:stripe", 100, 1_000],
  ] as const)("%s keeps max %s and block %s", (endpoint, maxRequests, blockDurationMs) => {
    expect(rateLimiter.configs[endpoint]).toMatchObject({ maxRequests, blockDurationMs });
  });
});
