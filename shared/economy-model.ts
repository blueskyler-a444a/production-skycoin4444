import { SKY444T_TOKEN, isFinancialSandboxEnabled, splitCharityWager } from "./sky444t-treasury";

export const ECONOMY_DISCLAIMER =
  "SKY444T is a $0-value Ethereum Sepolia testnet token. Modeled USD figures are sandbox unit-economics projections, not live fiat revenue, and SKY444T cannot be cashed out.";

export const DEFAULT_FEE_CONFIG = {
  marketplacePlatformBps: 500,
  marketplaceCharityBps: 200,
  marketplaceVendorBps: 9300,
  creatorShareBps: 8500,
  creatorPlatformBps: 1000,
  creatorCharityBps: 500,
  wagerPlatformBps: 100,
  wagerCharityBps: 100,
  schoolProMonthlyCents: 1200,
  schoolCertificationCents: 4900,
  schoolPlatformBps: 8000,
  schoolCharityBps: 2000,
  featuredSlotSky444t: 40,
  listingBoostSky444t: 25,
  cosmeticBadgeSky444t: 12,
  tournamentEntrySky444t: 15,
  studyStreakBoostSky444t: 8,
  sinkBurnBps: 2000,
  sinkRecycleBps: 8000,
} as const;

export type EconomyFeeConfig = {
  marketplacePlatformBps: number;
  marketplaceCharityBps: number;
  marketplaceVendorBps: number;
  creatorShareBps: number;
  creatorPlatformBps: number;
  creatorCharityBps: number;
  wagerPlatformBps: number;
  wagerCharityBps: number;
  schoolProMonthlyCents: number;
  schoolCertificationCents: number;
  schoolPlatformBps: number;
  schoolCharityBps: number;
  featuredSlotSky444t: number;
  listingBoostSky444t: number;
  cosmeticBadgeSky444t: number;
  tournamentEntrySky444t: number;
  studyStreakBoostSky444t: number;
  sinkBurnBps: number;
  sinkRecycleBps: number;
};

export const VENDOR_BADGE_TIERS = [
  { id: "verified", label: "PGP Verified", minTrust: 0, minEscrow: 0, summary: "OpenPGP fingerprint published and listing reviewed." },
  { id: "silver", label: "Silver Vendor", minTrust: 95, minEscrow: 4.5, summary: "High trust score with consistent escrow ratings." },
  { id: "gold", label: "Gold Vendor", minTrust: 97, minEscrow: 4.8, summary: "Top-quartile trust, escrow, and fulfillment record." },
  { id: "platinum", label: "Platinum Vendor", minTrust: 98, minEscrow: 4.9, summary: "Featured-slot eligible vendor with platinum review." },
] as const;

export type VendorBadgeTierId = (typeof VENDOR_BADGE_TIERS)[number]["id"];

export const FEATURED_VENDOR_SLOTS = [
  { slotId: "hero-1", label: "Hero featured slot", monthlySky444t: 40, perk: "Homepage Super Shop hero placement" },
  { slotId: "rail-2", label: "Category rail slot", monthlySky444t: 28, perk: "Pinned category rail listing" },
  { slotId: "charity-3", label: "Charity spotlight slot", monthlySky444t: 22, perk: "Charity bundle spotlight" },
] as const;

export const SCHOOL_PRICING_TIERS = [
  {
    id: "core",
    label: "Core tracks",
    priceCents: 0,
    interval: "forever",
    summary: "Five published Sky School tracks, quizzes, mastery badges, and HOPE AI study tutor remain free.",
  },
  {
    id: "pro",
    label: "Sky School Pro",
    priceCents: DEFAULT_FEE_CONFIG.schoolProMonthlyCents,
    interval: "month",
    summary: "Study-streak multipliers, downloadable lab packs, and priority tutor drafts. Sandbox checkout only.",
  },
  {
    id: "certification",
    label: "Certification tier",
    priceCents: DEFAULT_FEE_CONFIG.schoolCertificationCents,
    interval: "once",
    summary: "Proctored-style certification exam track and shareable completion record. Not a government credential.",
  },
] as const;

export type SchoolTierId = (typeof SCHOOL_PRICING_TIERS)[number]["id"];

export const TOKEN_SINK_CATALOG = [
  { id: "cosmetic-badge", label: "Cosmetic badge", costSky444t: DEFAULT_FEE_CONFIG.cosmeticBadgeSky444t, summary: "Profile cosmetic that recycles SKY444T to the treasury." },
  { id: "tournament-entry", label: "Tournament entry sink", costSky444t: DEFAULT_FEE_CONFIG.tournamentEntrySky444t, summary: "Arcade tournament seat paid in $0-value test tokens." },
  { id: "listing-boost", label: "Vendor listing boost", costSky444t: DEFAULT_FEE_CONFIG.listingBoostSky444t, summary: "Temporary Super Shop ranking boost." },
  { id: "featured-slot", label: "Featured vendor slot", costSky444t: DEFAULT_FEE_CONFIG.featuredSlotSky444t, summary: "Promoted vendor placement for one cycle." },
  { id: "study-streak", label: "Study-streak multiplier", costSky444t: DEFAULT_FEE_CONFIG.studyStreakBoostSky444t, summary: "Optional Sky School streak cosmetic multiplier." },
] as const;

export type TokenSinkId = (typeof TOKEN_SINK_CATALOG)[number]["id"];

export const PREMIUM_CREATOR_OFFERS = [
  { id: "premium-vod", label: "Gated premium VOD", priceSky444t: 18, summary: "Subscriber-only replay of a published creator video." },
  { id: "premium-stream", label: "Gated premium stream", priceSky444t: 12, summary: "Ticketed live room using sandbox SKY444T." },
  { id: "creator-tip", label: "Creator tip", priceSky444t: 5, summary: "One-time tip split 85/10/5 across creator, platform, and charity." },
  { id: "creator-sub", label: "Creator subscription", priceSky444t: 30, summary: "Monthly sandbox subscription with the same 85/10/5 split." },
] as const;

export type PremiumCreatorOfferId = (typeof PREMIUM_CREATOR_OFFERS)[number]["id"];

function assertWholeAmount(amount: number, label: string) {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`${label} must be a non-negative whole number.`);
  }
}

function bpsOf(amount: number, bps: number) {
  return Math.floor((amount * bps) / 10_000);
}

export function splitMarketplaceGmv(gmv: number, config: EconomyFeeConfig = DEFAULT_FEE_CONFIG) {
  assertWholeAmount(gmv, "GMV");
  const platform = bpsOf(gmv, config.marketplacePlatformBps);
  const charity = bpsOf(gmv, config.marketplaceCharityBps);
  const vendor = Math.max(0, gmv - platform - charity);
  return { gmv, platform, charity, vendor, platformBps: config.marketplacePlatformBps, charityBps: config.marketplaceCharityBps, vendorBps: config.marketplaceVendorBps };
}

export function splitCreatorRevenue(gross: number, config: EconomyFeeConfig = DEFAULT_FEE_CONFIG) {
  assertWholeAmount(gross, "Creator gross");
  const creator = bpsOf(gross, config.creatorShareBps);
  const platform = bpsOf(gross, config.creatorPlatformBps);
  const charity = Math.max(0, gross - creator - platform);
  return { gross, creator, platform, charity };
}

export function splitSchoolTuition(priceCents: number, config: EconomyFeeConfig = DEFAULT_FEE_CONFIG) {
  assertWholeAmount(priceCents, "Tuition");
  const platform = bpsOf(priceCents, config.schoolPlatformBps);
  const charity = Math.max(0, priceCents - platform);
  return { priceCents, platform, charity };
}

export function splitCharityWagerEconomy(wager: number, charityBoostBps = 0, config: EconomyFeeConfig = DEFAULT_FEE_CONFIG) {
  const base = splitCharityWager(wager, charityBoostBps);
  const platform = Math.min(base.houseEdge, Math.max(0, bpsOf(wager, config.wagerPlatformBps) || (wager >= 1 ? 1 : 0)));
  const charityFromHouse = Math.max(0, base.houseEdge - platform);
  const charityPool = charityFromHouse + base.charityBoost;
  const playerRewardPool = base.playableStake;
  return {
    ...base,
    platformSustainability: platform,
    charityPool,
    playerRewardPool,
    charityTake: charityPool,
  };
}

export function recycleSinkSpend(amount: number, config: EconomyFeeConfig = DEFAULT_FEE_CONFIG) {
  assertWholeAmount(amount, "Sink amount");
  if (amount < 1) throw new Error("Sink amount must be at least 1 SKY444T.");
  const burned = bpsOf(amount, config.sinkBurnBps);
  const recycled = amount - burned;
  return { amount, burned, recycled, burnBps: config.sinkBurnBps, recycleBps: config.sinkRecycleBps };
}

export function vendorBadgeForTrust(trustScore: number, escrowRating: number, pgpVerified: boolean): VendorBadgeTierId | null {
  if (!pgpVerified) return null;
  const ranked = [...VENDOR_BADGE_TIERS].reverse();
  return ranked.find((tier) => trustScore >= tier.minTrust && escrowRating >= tier.minEscrow)?.id ?? "verified";
}

export function remainingBalancedSupply(input: { circulating: number; burned: number; total?: number }) {
  const total = input.total ?? SKY444T_TOKEN.totalSupply;
  return Math.max(0, total - Math.max(0, input.circulating) - Math.max(0, input.burned));
}

export type UnitEconomicsInput = {
  monthlyVisitors: number;
  conversionRateBps: number;
  averageOrderSky444t: number;
  marketplacePlatformBps: number;
  marketplaceCharityBps: number;
  creatorGrossSky444t: number;
  creatorPlatformBps: number;
  creatorCharityBps: number;
  schoolProSubscribers: number;
  schoolCertifications: number;
  schoolProPriceSky444t: number;
  schoolCertPriceSky444t: number;
  featuredSlotSales: number;
  sinkSpendSky444t: number;
  monthlyOpexSky444t: number;
  wagerVolumeSky444t: number;
};

export const DEFAULT_SIMULATOR_INPUT: UnitEconomicsInput = {
  monthlyVisitors: 12_000,
  conversionRateBps: 250,
  averageOrderSky444t: 180,
  marketplacePlatformBps: DEFAULT_FEE_CONFIG.marketplacePlatformBps,
  marketplaceCharityBps: DEFAULT_FEE_CONFIG.marketplaceCharityBps,
  creatorGrossSky444t: 8_000,
  creatorPlatformBps: DEFAULT_FEE_CONFIG.creatorPlatformBps,
  creatorCharityBps: DEFAULT_FEE_CONFIG.creatorCharityBps,
  schoolProSubscribers: 80,
  schoolCertifications: 12,
  schoolProPriceSky444t: 120,
  schoolCertPriceSky444t: 490,
  featuredSlotSales: 6,
  sinkSpendSky444t: 1_400,
  monthlyOpexSky444t: 4_500,
  wagerVolumeSky444t: 6_000,
};

export function projectUnitEconomics(input: UnitEconomicsInput) {
  const orders = Math.floor((input.monthlyVisitors * input.conversionRateBps) / 10_000);
  const gmv = orders * input.averageOrderSky444t;
  const marketplace = splitMarketplaceGmv(gmv, {
    ...DEFAULT_FEE_CONFIG,
    marketplacePlatformBps: input.marketplacePlatformBps,
    marketplaceCharityBps: input.marketplaceCharityBps,
    marketplaceVendorBps: Math.max(0, 10_000 - input.marketplacePlatformBps - input.marketplaceCharityBps),
  });
  const creator = splitCreatorRevenue(input.creatorGrossSky444t, {
    ...DEFAULT_FEE_CONFIG,
    creatorPlatformBps: input.creatorPlatformBps,
    creatorCharityBps: input.creatorCharityBps,
    creatorShareBps: Math.max(0, 10_000 - input.creatorPlatformBps - input.creatorCharityBps),
  });
  const schoolGross = input.schoolProSubscribers * input.schoolProPriceSky444t + input.schoolCertifications * input.schoolCertPriceSky444t;
  const school = splitSchoolTuition(schoolGross);
  const featured = input.featuredSlotSales * DEFAULT_FEE_CONFIG.featuredSlotSky444t;
  const sinks = recycleSinkSpend(Math.max(1, input.sinkSpendSky444t));
  const wager = splitCharityWagerEconomy(Math.max(1, input.wagerVolumeSky444t), 0);
  const netPlatformRevenue = marketplace.platform + creator.platform + school.platform + featured + wager.platformSustainability;
  const charityImpact = marketplace.charity + creator.charity + school.charity + wager.charityPool;
  const monthlyMargin = netPlatformRevenue - input.monthlyOpexSky444t;
  const takeRate = gmv > 0 ? marketplace.platform / gmv : 0;
  const breakEvenGmv = takeRate > 0 ? Math.ceil(input.monthlyOpexSky444t / takeRate) : null;
  return {
    orders,
    gmv,
    marketplace,
    creator,
    schoolGross,
    school,
    featured,
    sinks,
    wager,
    netPlatformRevenue,
    charityImpact,
    creatorPayouts: creator.creator,
    vendorPayouts: marketplace.vendor,
    monthlyOpex: input.monthlyOpexSky444t,
    monthlyMargin,
    profitable: monthlyMargin >= 0,
    breakEvenGmv,
    modeledUsdValue: 0,
    disclaimer: ECONOMY_DISCLAIMER,
  };
}

export function financialCheckoutGate(feature: string) {
  if (!isFinancialSandboxEnabled()) {
    return {
      ok: false as const,
      message: `${feature} stays fail-closed while ENABLE_FINANCIAL_FEATURES is false. SKY444T is a $0-value Sepolia testnet token and no fiat cash-out is available.`,
    };
  }
  return { ok: true as const };
}

export function isSchoolTierId(value: string): value is SchoolTierId {
  return SCHOOL_PRICING_TIERS.some((tier) => tier.id === value);
}

export function isTokenSinkId(value: string): value is TokenSinkId {
  return TOKEN_SINK_CATALOG.some((sink) => sink.id === value);
}

export function isPremiumCreatorOfferId(value: string): value is PremiumCreatorOfferId {
  return PREMIUM_CREATOR_OFFERS.some((offer) => offer.id === value);
}
