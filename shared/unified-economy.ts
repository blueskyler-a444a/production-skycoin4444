import { SKY444T_SUPPLY_SPLIT, SKY444T_UTILITY_CREDIT_USD } from "./sky444t-treasury";

export const UNIFIED_ECONOMY_DISCLAIMER =
  "Unified profit figures mix recorded sandbox ledger events with modeled utility value. SKY444T is a $0-value Sepolia testnet / in-app utility credit at $0.44 inside the platform. Stripe amounts are test-mode unless live keys are configured. Nothing here is cash revenue, an IPO, or an investment return.";

export type UnifiedStreamId = "charity-wager" | "marketplace" | "hope-ai" | "sky-school" | "boards-social";

export type UnifiedStreamBreakdown = {
  id: UnifiedStreamId;
  label: string;
  route: string;
  grossUtilityUsd: number;
  platformUtilityUsd: number;
  charityUtilityUsd: number;
  providerOrSupplierCostUsd: number;
  netMarginUsd: number;
  eventCount: number;
  notes: string;
};

export function sky444tToUtilityUsd(amount: number): number {
  return Number((Math.max(0, amount) * SKY444T_UTILITY_CREDIT_USD).toFixed(4));
}

export function centsToUsd(cents: number): number {
  return Number((cents / 100).toFixed(4));
}

export function buildUnifiedProfitBreakdown(input: {
  wagerPlatformSky444t: number;
  wagerCharitySky444t: number;
  wagerGrossSky444t: number;
  wagerEvents: number;
  marketplaceRetailCents: number;
  marketplaceSupplierCostCents: number;
  marketplaceEvents: number;
  aiBilledUsd: number;
  aiProviderCostUsd: number;
  aiEvents: number;
  schoolPlatformSky444t: number;
  schoolCharitySky444t: number;
  schoolGrossSky444t: number;
  schoolEvents: number;
  boardsSocialSky444t: number;
  boardsSocialEvents: number;
}): {
  streams: UnifiedStreamBreakdown[];
  totals: {
    grossUtilityUsd: number;
    providerOrSupplierCostUsd: number;
    charityUtilityUsd: number;
    netMarginUsd: number;
  };
  split: typeof SKY444T_SUPPLY_SPLIT;
  disclaimer: string;
} {
  const streams: UnifiedStreamBreakdown[] = [
    {
      id: "charity-wager",
      label: "Charity Wager",
      route: "/gaming-for-charity",
      grossUtilityUsd: sky444tToUtilityUsd(input.wagerGrossSky444t),
      platformUtilityUsd: sky444tToUtilityUsd(input.wagerPlatformSky444t),
      charityUtilityUsd: sky444tToUtilityUsd(input.wagerCharitySky444t),
      providerOrSupplierCostUsd: 0,
      netMarginUsd: sky444tToUtilityUsd(input.wagerPlatformSky444t),
      eventCount: input.wagerEvents,
      notes: "Platform sustainability fee is the modeled margin; charity pool is impact, not profit.",
    },
    {
      id: "marketplace",
      label: "Super Shop / dropship",
      route: "/marketplace",
      grossUtilityUsd: centsToUsd(input.marketplaceRetailCents),
      platformUtilityUsd: centsToUsd(Math.max(0, input.marketplaceRetailCents - input.marketplaceSupplierCostCents)),
      charityUtilityUsd: 0,
      providerOrSupplierCostUsd: centsToUsd(input.marketplaceSupplierCostCents),
      netMarginUsd: centsToUsd(input.marketplaceRetailCents - input.marketplaceSupplierCostCents),
      eventCount: input.marketplaceEvents,
      notes: "Dropship retail uses +44% markup over supplier cost. Admin fulfills from the original DHgate listing.",
    },
    {
      id: "hope-ai",
      label: "HOPE AI",
      route: "/hope-ai",
      grossUtilityUsd: Number(input.aiBilledUsd.toFixed(6)),
      platformUtilityUsd: Number(input.aiBilledUsd.toFixed(6)),
      charityUtilityUsd: 0,
      providerOrSupplierCostUsd: Number(input.aiProviderCostUsd.toFixed(6)),
      netMarginUsd: Number((input.aiBilledUsd - input.aiProviderCostUsd).toFixed(6)),
      eventCount: input.aiEvents,
      notes: "Billed at Groq llama-3.1-8b-instant cost plus 25% by default.",
    },
    {
      id: "sky-school",
      label: "Sky School",
      route: "/sky-school",
      grossUtilityUsd: sky444tToUtilityUsd(input.schoolGrossSky444t),
      platformUtilityUsd: sky444tToUtilityUsd(input.schoolPlatformSky444t),
      charityUtilityUsd: sky444tToUtilityUsd(input.schoolCharitySky444t),
      providerOrSupplierCostUsd: 0,
      netMarginUsd: sky444tToUtilityUsd(input.schoolPlatformSky444t),
      eventCount: input.schoolEvents,
      notes: "Pro and certificate unlocks split platform / charity in sandbox SKY444T.",
    },
    {
      id: "boards-social",
      label: "Boards & Social",
      route: "/boards",
      grossUtilityUsd: sky444tToUtilityUsd(input.boardsSocialSky444t),
      platformUtilityUsd: sky444tToUtilityUsd(input.boardsSocialSky444t),
      charityUtilityUsd: 0,
      providerOrSupplierCostUsd: 0,
      netMarginUsd: sky444tToUtilityUsd(input.boardsSocialSky444t),
      eventCount: input.boardsSocialEvents,
      notes: "Thread boosts and profile badges recycle SKY444T utility credits to the platform.",
    },
  ];

  const totals = streams.reduce(
    (acc, stream) => ({
      grossUtilityUsd: acc.grossUtilityUsd + stream.grossUtilityUsd,
      providerOrSupplierCostUsd: acc.providerOrSupplierCostUsd + stream.providerOrSupplierCostUsd,
      charityUtilityUsd: acc.charityUtilityUsd + stream.charityUtilityUsd,
      netMarginUsd: acc.netMarginUsd + stream.netMarginUsd,
    }),
    { grossUtilityUsd: 0, providerOrSupplierCostUsd: 0, charityUtilityUsd: 0, netMarginUsd: 0 },
  );

  return {
    streams,
    totals: {
      grossUtilityUsd: Number(totals.grossUtilityUsd.toFixed(4)),
      providerOrSupplierCostUsd: Number(totals.providerOrSupplierCostUsd.toFixed(4)),
      charityUtilityUsd: Number(totals.charityUtilityUsd.toFixed(4)),
      netMarginUsd: Number(totals.netMarginUsd.toFixed(4)),
    },
    split: SKY444T_SUPPLY_SPLIT,
    disclaimer: UNIFIED_ECONOMY_DISCLAIMER,
  };
}
