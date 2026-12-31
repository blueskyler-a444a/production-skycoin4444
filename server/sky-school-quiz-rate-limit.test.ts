import { describe, expect, it } from "vitest";
import { createQuizSubmissionLimiter } from "./sky-school-quiz-rate-limit";

describe("Sky School quiz submission limiter", () => {
  it("allows the configured number of attempts and blocks the next one", () => {
    let now = 10_000;
    const limiter = createQuizSubmissionLimiter({ limit: 2, windowMs: 60_000, now: () => now });
    expect(limiter.consume("user:7").allowed).toBe(true);
    expect(limiter.consume("user:7").allowed).toBe(true);
    const blocked = limiter.consume("user:7");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBe(60_000);
  });

  it("isolates users and expires attempts after the window", () => {
    let now = 20_000;
    const limiter = createQuizSubmissionLimiter({ limit: 1, windowMs: 1_000, now: () => now });
    expect(limiter.consume("user:1").allowed).toBe(true);
    expect(limiter.consume("user:2").allowed).toBe(true);
    expect(limiter.consume("user:1").allowed).toBe(false);
    now += 1_001;
    expect(limiter.consume("user:1").allowed).toBe(true);
  });

  it("does not consume capacity when a request is rejected", () => {
    let now = 0;
    const limiter = createQuizSubmissionLimiter({ limit: 1, windowMs: 100, now: () => now });
    limiter.consume("user:3");
    expect(limiter.consume("user:3").allowed).toBe(false);
    now = 101;
    expect(limiter.consume("user:3").allowed).toBe(true);
  });
});
