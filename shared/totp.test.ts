import { describe, expect, it } from "vitest";
import { generateTotpSecret, totpAt, totpOtpauthUrl, verifyTotp } from "./totp";

// RFC 6238 Appendix B SHA-1 test secret: ASCII "12345678901234567890".
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("totp", () => {
  it("matches RFC 6238 SHA-1 vectors (truncated to 6 digits)", () => {
    expect(totpAt(RFC_SECRET, 59_000)).toBe("287082");
    expect(totpAt(RFC_SECRET, 1_111_111_109_000)).toBe("081804");
    expect(totpAt(RFC_SECRET, 1_234_567_890_000)).toBe("005924");
  });

  it("verifies within a one-step window and rejects outside it", () => {
    const at = 1_700_000_000_000;
    const code = totpAt(RFC_SECRET, at);
    expect(verifyTotp(RFC_SECRET, code, at)).toBe(true);
    expect(verifyTotp(RFC_SECRET, code, at + 30_000)).toBe(true);
    expect(verifyTotp(RFC_SECRET, code, at - 30_000)).toBe(true);
    expect(verifyTotp(RFC_SECRET, code, at + 120_000)).toBe(false);
  });

  it("tolerates whitespace in codes and rejects malformed codes", () => {
    const at = 1_700_000_000_000;
    const code = totpAt(RFC_SECRET, at);
    expect(verifyTotp(RFC_SECRET, ` ${code.slice(0, 3)} ${code.slice(3)} `, at)).toBe(true);
    expect(verifyTotp(RFC_SECRET, "12345", at)).toBe(false);
    expect(verifyTotp(RFC_SECRET, "abcdef", at)).toBe(false);
    expect(verifyTotp(RFC_SECRET, "", at)).toBe(false);
  });

  it("fails closed for empty or corrupt stored secrets", () => {
    expect(verifyTotp("", "000000")).toBe(false);
    expect(verifyTotp("!!!not-base32!!!", "000000")).toBe(false);
    expect(verifyTotp("GEZD", "000000")).toBe(false);
    expect(() => totpAt("")).toThrow(/too short/);
  });

  it("generates base32 secrets of the requested strength", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(verifyTotp(secret, totpAt(secret))).toBe(true);
    expect(() => generateTotpSecret(8)).toThrow(/at least 16 bytes/);
    expect(() => generateTotpSecret(20.5)).toThrow(/at least 16 bytes/);
  });

  it("builds an otpauth URL with encoded label and parameters", () => {
    const url = totpOtpauthUrl(RFC_SECRET, "skyler@example.com");
    expect(url.startsWith("otpauth://totp/SKYCOIN4444%3Askyler%40example.com?")).toBe(true);
    const params = new URLSearchParams(url.split("?")[1]);
    expect(params.get("secret")).toBe(RFC_SECRET);
    expect(params.get("algorithm")).toBe("SHA1");
    expect(params.get("digits")).toBe("6");
    expect(params.get("period")).toBe("30");
  });
});
