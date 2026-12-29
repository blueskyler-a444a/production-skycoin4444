import { afterEach, describe, expect, it } from "vitest";
import {
  assertAllowedOAuthRedirectUri,
  decodeOAuthState,
  getAllowedOrigins,
  getCanonicalOrigin,
  isAllowedOrigin,
} from "./canonical-origin";

const ORIGINAL = {
  CANONICAL_ORIGIN: process.env.CANONICAL_ORIGIN,
  PUBLIC_URL: process.env.PUBLIC_URL,
  STAGING_ORIGIN: process.env.STAGING_ORIGIN,
  VITE_PUBLIC_URL: process.env.VITE_PUBLIC_URL,
  CORS_ORIGINS: process.env.CORS_ORIGINS,
};

afterEach(() => {
  for (const [key, value] of Object.entries(ORIGINAL)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("canonical origin configuration", () => {
  it("prefers CANONICAL_ORIGIN over PUBLIC_URL", () => {
    process.env.PUBLIC_URL = "https://skycoin4444.com";
    process.env.CANONICAL_ORIGIN = "https://staging.skycoin4444.com";
    expect(getCanonicalOrigin()).toBe("https://staging.skycoin4444.com");
  });

  it("allows the canonical origin, www alias, and localhost", () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    process.env.PUBLIC_URL = "https://skycoin4444.com";
    expect(getAllowedOrigins().has("https://skycoin4444.com")).toBe(true);
    expect(isAllowedOrigin("https://www.skycoin4444.com")).toBe(true);
    expect(isAllowedOrigin("https://skycoin4444.net")).toBe(true);
    expect(isAllowedOrigin("https://www.skycoin4444.net")).toBe(true);
    expect(isAllowedOrigin("https://skycoin4444.info")).toBe(true);
    expect(isAllowedOrigin("https://skycoin4444.store")).toBe(true);
    expect(isAllowedOrigin("http://localhost:3000")).toBe(true);
    expect(isAllowedOrigin("https://evil.example")).toBe(false);
  });

  it("accepts a canonical OAuth callback and rejects open redirects", () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    process.env.PUBLIC_URL = "https://skycoin4444.com";
    expect(() =>
      assertAllowedOAuthRedirectUri("https://skycoin4444.com/api/oauth/callback")
    ).not.toThrow();
    expect(() =>
      assertAllowedOAuthRedirectUri("https://evil.example/api/oauth/callback")
    ).toThrow(/not an allowed origin/);
    expect(() =>
      assertAllowedOAuthRedirectUri("https://skycoin4444.com/steal")
    ).toThrow(/Invalid OAuth redirect URI/);
  });

  it("decodes a valid OAuth state payload", () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    const state = Buffer.from("https://skycoin4444.com/api/oauth/callback", "utf8").toString("base64");
    expect(decodeOAuthState(state)).toBe("https://skycoin4444.com/api/oauth/callback");
  });

  it("keeps staging and production origins isolated", () => {
    process.env.CANONICAL_ORIGIN = "https://staging.skycoin4444.com";
    process.env.PUBLIC_URL = "https://staging.skycoin4444.com";
    process.env.STAGING_ORIGIN = "https://staging.skycoin4444.com";
    expect(isAllowedOrigin("https://staging.skycoin4444.com")).toBe(true);
    expect(isAllowedOrigin("https://skycoin4444.com")).toBe(false);
    expect(isAllowedOrigin("https://skycoin4444.net")).toBe(false);
    expect(() =>
      assertAllowedOAuthRedirectUri("https://skycoin4444.com/api/oauth/callback")
    ).toThrow(/not an allowed origin/);
  });
});
