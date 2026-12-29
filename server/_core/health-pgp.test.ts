import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function healthPgpRegistrationEnabled(env: NodeJS.ProcessEnv): boolean {
  return env.ENABLE_PGP_REGISTRATION === "true";
}

describe("/api/health PGP registration flag", () => {
  it("reports ENABLE_PGP_REGISTRATION === true and stays fail-closed otherwise", () => {
    expect(healthPgpRegistrationEnabled({})).toBe(false);
    expect(healthPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: undefined })).toBe(false);
    expect(healthPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "false" })).toBe(false);
    expect(healthPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "TRUE" })).toBe(false);
    expect(healthPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "1" })).toBe(false);
    expect(healthPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "true" })).toBe(true);
  });

  it("wires the health endpoint to the fail-closed env check", () => {
    const source = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
    expect(source).toContain('pgpRegistrationEnabled: process.env.ENABLE_PGP_REGISTRATION === "true"');
    expect(source).not.toContain("pgpRegistrationEnabled: false");
  });
});
