import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEE_CONFIG,
  ECONOMY_DISCLAIMER,
  financialCheckoutGate,
  projectUnitEconomics,
  recycleSinkSpend,
  remainingBalancedSupply,
  splitCharityWagerEconomy,
  splitCreatorRevenue,
  splitMarketplaceGmv,
  splitSchoolTuition,
  vendorBadgeForTrust,
  DEFAULT_SIMULATOR_INPUT,
} from "../shared/economy-model";
import { SKY444T_TOKEN } from "../shared/sky444t-treasury";

describe("economy profitability model", () => {
  it("splits marketplace GMV into 5% platform, 2% charity, and 93% vendor", () => {
    const split = splitMarketplaceGmv(10_000);
    expect(split.platform).toBe(500);
    expect(split.charity).toBe(200);
    expect(split.vendor).toBe(9300);
    expect(DEFAULT_FEE_CONFIG.marketplaceVendorBps).toBe(9300);
  });

  it("splits creator revenue 85/10/5", () => {
    const split = splitCreatorRevenue(1000);
    expect(split.creator).toBe(850);
    expect(split.platform).toBe(100);
    expect(split.charity).toBe(50);
  });

  it("keeps core school free and allocates paid tuition to platform plus charity", () => {
    expect(splitSchoolTuition(0).priceCents).toBe(0);
    const tuition = splitSchoolTuition(1200);
    expect(tuition.platform + tuition.charity).toBe(1200);
  });

  it("splits charity wagers into platform sustainability, charity pool, and player reward pool", () => {
    const split = splitCharityWagerEconomy(100, 0);
    expect(split.platformSustainability + split.charityPool + split.playerRewardPool).toBe(100);
    expect(split.playerRewardPool).toBe(split.playableStake);
    expect(split.platformSustainability).toBeGreaterThan(0);
  });

  it("recycles most sink spend and burns a minority share", () => {
    const recycle = recycleSinkSpend(100);
    expect(recycle.burned).toBe(20);
    expect(recycle.recycled).toBe(80);
    expect(remainingBalancedSupply({ circulating: 1000, burned: 20 })).toBe(SKY444T_TOKEN.totalSupply - 1020);
  });

  it("assigns verified PGP vendor badge tiers from trust and escrow", () => {
    expect(vendorBadgeForTrust(98, 4.9, true)).toBe("platinum");
    expect(vendorBadgeForTrust(90, 4.2, true)).toBe("verified");
    expect(vendorBadgeForTrust(99, 5, false)).toBeNull();
  });

  it("projects unit economics without inventing a USD token price", () => {
    const projection = projectUnitEconomics(DEFAULT_SIMULATOR_INPUT);
    expect(projection.gmv).toBeGreaterThan(0);
    expect(projection.netPlatformRevenue).toBeGreaterThan(0);
    expect(projection.modeledUsdValue).toBe(0);
    expect(projection.disclaimer).toMatch(/\$0-value/);
    expect(ECONOMY_DISCLAIMER).toMatch(/cannot be cashed out/);
  });

  it("fail-closes paid checkout when financial features are disabled", () => {
    const previous = process.env.ENABLE_FINANCIAL_FEATURES;
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    const gate = financialCheckoutGate("Sky School Pro");
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.message).toMatch(/fail-closed/);
    process.env.ENABLE_FINANCIAL_FEATURES = previous;
  });
});
