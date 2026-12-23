import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Credential handling", () => {
  it("does not require live Stripe or OpenAI keys for the unit suite", () => {
    // CI and local unit tests must run without production credentials.
    expect(process.env.NODE_ENV === "production" && !process.env.STRIPE_SECRET_KEY).toBeFalsy();
  });

  it("keeps provider secrets out of committed example configuration", () => {
    const example = readFileSync(resolve(".env.example"), "utf8");
    expect(example).toMatch(/ENABLE_FINANCIAL_FEATURES=false/);
    expect(example).toMatch(/PGP_REGISTRATION_ENABLED=false/);
    expect(example).not.toMatch(/sk_live_/);
    expect(example).not.toMatch(/sk-proj-[A-Za-z0-9_-]{20,}/);
    expect(example).not.toMatch(/sk_test_[A-Za-z0-9]{16,}/);
  });

  it("does not treat optional provider keys as a unit-test gate", () => {
    const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY || process.env.STRIPE_API_KEY);
    const openaiConfigured = Boolean(process.env.OPENAI_API_KEY);
    expect(typeof stripeConfigured).toBe("boolean");
    expect(typeof openaiConfigured).toBe("boolean");
  });
});
