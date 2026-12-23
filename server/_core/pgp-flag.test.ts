import { describe, expect, it } from "vitest";
import { isPgpRegistrationEnabled } from "./pgp-flag";

describe("PGP registration flag", () => {
  it("defaults to false when unset", () => {
    expect(isPgpRegistrationEnabled({})).toBe(false);
  });

  it("stays false for production-style explicit false values", () => {
    expect(isPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "false" })).toBe(false);
    expect(isPgpRegistrationEnabled({ PGP_REGISTRATION_ENABLED: "false" })).toBe(false);
  });

  it("enables only when the env var is the string true", () => {
    expect(isPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "true" })).toBe(true);
    expect(isPgpRegistrationEnabled({ PGP_REGISTRATION_ENABLED: "true" })).toBe(true);
  });
});
