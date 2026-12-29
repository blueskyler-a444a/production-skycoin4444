import { describe, expect, it } from "vitest";
import { EXAMPLE_HUNDRED_DOLLAR_SALE, splitSaleCents } from "@shared/commission";
import { generateTotpSecret, totpAt, verifyTotp } from "@shared/totp";
import { FEATURE_STATUS } from "@shared/feature-status";
import { ECOSYSTEM_HUBS } from "@shared/ecosystem-hubs";
import { catalogRoutesFromAppSource, crawlPassRate } from "@shared/route-catalog";
import { readFileSync } from "node:fs";

describe("sprint 103 ecosystem", () => {
  it("splits a $100 sale into $44 admin and $56 supplier", () => {
    expect(EXAMPLE_HUNDRED_DOLLAR_SALE.adminCents).toBe(4400);
    expect(EXAMPLE_HUNDRED_DOLLAR_SALE.supplierCents).toBe(5600);
    expect(splitSaleCents(10_000).disclaimer).toMatch(/Calculation only/);
  });

  it("verifies a current TOTP code", () => {
    const secret = generateTotpSecret();
    const code = totpAt(secret);
    expect(verifyTotp(secret, code)).toBe(true);
    expect(verifyTotp(secret, "000000")).toBe(false);
  });

  it("defines eight hubs and Live/Beta/Planned badges", () => {
    expect(ECOSYSTEM_HUBS).toHaveLength(8);
    expect(FEATURE_STATUS.every((entry) => ["Live", "Beta", "Planned"].includes(entry.status))).toBe(true);
  });

  it("crawls App.tsx routes into hubs", () => {
    const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
    const routes = catalogRoutesFromAppSource(app);
    const crawl = crawlPassRate(routes, (path) => app.includes(`path="${path}"`));
    expect(crawl.rate).toBe(1);
    expect(app).toContain('path="/terms"');
    expect(app).toContain('path="/privacy"');
    expect(app).toContain('path="/market"');
  });
});
