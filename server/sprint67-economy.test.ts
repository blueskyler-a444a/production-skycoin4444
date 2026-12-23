import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEE_CONFIG,
  ECONOMY_DISCLAIMER,
  PREMIUM_CREATOR_OFFERS,
  SCHOOL_PRICING_TIERS,
  TOKEN_SINK_CATALOG,
  financialCheckoutGate,
  isPremiumCreatorOfferId,
  isSchoolTierId,
  isTokenSinkId,
  projectUnitEconomics,
  recycleSinkSpend,
  remainingBalancedSupply,
  splitCharityWagerEconomy,
  splitCreatorRevenue,
  splitMarketplaceGmv,
  splitSchoolTuition,
  vendorBadgeForTrust,
  DEFAULT_SIMULATOR_INPUT,
} from "@shared/economy-model";
import {
  CHARITY_WAGER_GAMES,
  SKY444T_REWARDS,
  SKY444T_TOKEN,
  isFinancialSandboxEnabled,
  remainingTreasury,
  settleCharityWager,
  sky444tShopPrice,
  splitCharityWager,
} from "@shared/sky444t-treasury";

const marketplaceAmounts = Array.from({ length: 220 }, (_, index) => index);
const creatorAmounts = Array.from({ length: 120 }, (_, index) => index);
const schoolAmounts = Array.from({ length: 90 }, (_, index) => index * 10);
const sinkAmounts = Array.from({ length: 70 }, (_, index) => index + 1);
const wagerAmounts = Array.from({ length: 70 }, (_, index) => index + 1);
const shopCents = Array.from({ length: 40 }, (_, index) => (index + 1) * 25);

describe("Sprint 67 economy fee splits", () => {
  it("keeps the published Super Shop, creator, school, and sink constants", () => {
    expect(DEFAULT_FEE_CONFIG.marketplacePlatformBps).toBe(500);
    expect(DEFAULT_FEE_CONFIG.marketplaceCharityBps).toBe(200);
    expect(DEFAULT_FEE_CONFIG.marketplaceVendorBps).toBe(9300);
    expect(DEFAULT_FEE_CONFIG.creatorShareBps).toBe(8500);
    expect(DEFAULT_FEE_CONFIG.creatorPlatformBps).toBe(1000);
    expect(DEFAULT_FEE_CONFIG.creatorCharityBps).toBe(500);
    expect(DEFAULT_FEE_CONFIG.schoolProMonthlyCents).toBe(1200);
    expect(DEFAULT_FEE_CONFIG.schoolCertificationCents).toBe(4900);
    expect(DEFAULT_FEE_CONFIG.sinkBurnBps).toBe(2000);
    expect(DEFAULT_FEE_CONFIG.sinkRecycleBps).toBe(8000);
    expect(SKY444T_TOKEN.totalSupply).toBe(1_000_000);
    expect(SKY444T_TOKEN.valueUsd).toBe(0);
    expect(SKY444T_TOKEN.chainId).toBe(11155111);
    expect(ECONOMY_DISCLAIMER).toMatch(/\$0-value Ethereum Sepolia/);
  });

  it.each(marketplaceAmounts)("conserves marketplace GMV %s across the 5/2/93 split", (gmv) => {
    const split = splitMarketplaceGmv(gmv);
    expect(split.platform).toBe(Math.floor((gmv * 500) / 10_000));
    expect(split.charity).toBe(Math.floor((gmv * 200) / 10_000));
    expect(split.vendor).toBe(gmv - split.platform - split.charity);
    expect(split.platform + split.charity + split.vendor).toBe(gmv);
    expect(split.vendor).toBeGreaterThanOrEqual(0);
  });

  it.each(creatorAmounts)("conserves creator gross %s across the 85/10/5 split", (gross) => {
    const split = splitCreatorRevenue(gross);
    expect(split.creator).toBe(Math.floor((gross * 8500) / 10_000));
    expect(split.platform).toBe(Math.floor((gross * 1000) / 10_000));
    expect(split.charity).toBe(gross - split.creator - split.platform);
    expect(split.creator + split.platform + split.charity).toBe(gross);
  });

  it.each(schoolAmounts)("allocates school tuition %s to platform and charity", (priceCents) => {
    const split = splitSchoolTuition(priceCents);
    expect(split.platform).toBe(Math.floor((priceCents * 8000) / 10_000));
    expect(split.charity).toBe(priceCents - split.platform);
    expect(split.platform + split.charity).toBe(priceCents);
  });

  it.each(sinkAmounts)("burns 20 percent and recycles the rest of sink spend %s", (amount) => {
    const sink = recycleSinkSpend(amount);
    expect(sink.burned).toBe(Math.floor((amount * 2000) / 10_000));
    expect(sink.recycled).toBe(amount - sink.burned);
    expect(sink.burned + sink.recycled).toBe(amount);
    expect(sink.burnBps + sink.recycleBps).toBe(10_000);
  });

  it.each(wagerAmounts)("splits charity wager %s into house edge, charity pool, and playable stake", (wager) => {
    const base = splitCharityWager(wager, 0);
    const split = splitCharityWagerEconomy(wager, 0);
    expect(base.houseEdge).toBeGreaterThanOrEqual(1);
    expect(base.playableStake + base.charityTake).toBe(wager);
    expect(split.platformSustainability + split.charityPool).toBe(base.houseEdge);
    expect(split.playerRewardPool).toBe(base.playableStake);
    expect(split.charityTake).toBe(split.charityPool);
  });

  it.each(shopCents)("prices Super Shop cents %s as whole SKY444T units", (cents) => {
    expect(sky444tShopPrice(cents)).toBe(Math.max(1, Math.round(cents / 10)));
  });

  it.each([
    -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY,
  ])("rejects non-whole marketplace GMV %s", (gmv) => {
    expect(() => splitMarketplaceGmv(gmv as number)).toThrow(/non-negative whole number/);
  });

  it.each([0, -3, 1.2])("rejects invalid sink amount %s", (amount) => {
    expect(() => recycleSinkSpend(amount)).toThrow(/Sink amount/);
  });

  it.each([0, -1, 2.5])("rejects invalid charity wager %s", (wager) => {
    expect(() => splitCharityWager(wager)).toThrow(/positive whole SKY444T/);
  });

  it("settles a winning and losing charity wager without inventing extra tokens", () => {
    const split = splitCharityWager(100, 0);
    const win = settleCharityWager({ split, won: true, payoutMultiplier: 2 });
    const loss = settleCharityWager({ split, won: false, payoutMultiplier: 2 });
    expect(win.payout).toBe(split.playableStake * 2);
    expect(win.charityPoints).toBe(split.charityTake);
    expect(loss.payout).toBe(0);
    expect(loss.playerDelta).toBe(-100);
    expect(loss.charityPoints).toBe(split.charityTake + split.playableStake);
  });

  it("keeps checkout fail-closed unless financial features are explicitly enabled", () => {
    const previous = process.env.ENABLE_FINANCIAL_FEATURES;
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    expect(isFinancialSandboxEnabled()).toBe(false);
    expect(financialCheckoutGate("Super Shop checkout").ok).toBe(false);
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    expect(isFinancialSandboxEnabled()).toBe(true);
    expect(financialCheckoutGate("Super Shop checkout").ok).toBe(true);
    process.env.ENABLE_FINANCIAL_FEATURES = previous;
  });

  it("ranks vendor badges only after PGP verification", () => {
    expect(vendorBadgeForTrust(99, 5, false)).toBeNull();
    expect(vendorBadgeForTrust(90, 4, true)).toBe("verified");
    expect(vendorBadgeForTrust(96, 4.6, true)).toBe("silver");
    expect(vendorBadgeForTrust(97.5, 4.85, true)).toBe("gold");
    expect(vendorBadgeForTrust(99, 4.95, true)).toBe("platinum");
  });

  it("projects unit economics with a zero modeled USD value", () => {
    const projection = projectUnitEconomics(DEFAULT_SIMULATOR_INPUT);
    expect(projection.modeledUsdValue).toBe(0);
    expect(projection.disclaimer).toBe(ECONOMY_DISCLAIMER);
    expect(projection.marketplace.platform + projection.marketplace.charity + projection.marketplace.vendor).toBe(projection.gmv);
    expect(projection.sinks.burned + projection.sinks.recycled).toBe(projection.sinks.amount);
    expect(remainingTreasury(250_000)).toBe(750_000);
    expect(remainingBalancedSupply({ circulating: 100, burned: 20 })).toBe(SKY444T_TOKEN.totalSupply - 120);
  });

  it.each(SCHOOL_PRICING_TIERS.map((tier) => tier.id))("recognizes school tier %s", (id) => {
    expect(isSchoolTierId(id)).toBe(true);
  });

  it.each(TOKEN_SINK_CATALOG.map((sink) => sink.id))("recognizes token sink %s", (id) => {
    expect(isTokenSinkId(id)).toBe(true);
  });

  it.each(PREMIUM_CREATOR_OFFERS.map((offer) => offer.id))("recognizes creator offer %s", (id) => {
    expect(isPremiumCreatorOfferId(id)).toBe(true);
  });

  it.each(CHARITY_WAGER_GAMES)("publishes charity wager game %s", (game) => {
    expect(CHARITY_WAGER_GAMES).toContain(game);
  });

  it.each(Object.entries(SKY444T_REWARDS))("keeps sandbox reward %s positive and whole", (_reason, amount) => {
    expect(Number.isInteger(amount)).toBe(true);
    expect(amount).toBeGreaterThan(0);
  });
});
