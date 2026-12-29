import { describe, expect, it } from "vitest";
import {
  buildPledgeSharePath,
  buildPledgeShareText,
  computeCharityPledgeImpact,
  parsePledgeSearch,
} from "@shared/charity-pledge";

describe("Sprint 84 charity pledge calculator", () => {
  it("uses published modeled rates and labels SKY444T as a testnet utility credit", () => {
    const impact = computeCharityPledgeImpact(25, "clean-water");
    expect(impact.amountSky444t).toBe(25);
    expect(impact.modeledUnits).toBe(10);
    expect(impact.modeledUsd).toBe(11);
    expect(impact.tokenLabel).toMatch(/testnet utility credit/);
    expect(impact.disclaimer).toMatch(/not verified/i);
    expect(impact.disclaimer).toMatch(/\$0/);
  });

  it("clamps amounts and builds a shareable karma URL", () => {
    expect(computeCharityPledgeImpact(0, "local-food-banks").amountSky444t).toBe(1);
    expect(computeCharityPledgeImpact(99999, "local-food-banks").amountSky444t).toBe(10000);
    expect(buildPledgeSharePath(40, "animal-rescue")).toBe("/karma?amount=40&cause=animal-rescue");
    expect(parsePledgeSearch("?amount=40&cause=animal-rescue").causeName).toBe("Animal Rescue");
    expect(buildPledgeShareText(10, "tech-education", "https://example.test")).toMatch(/SKY444T testnet utility credit/);
  });
});
