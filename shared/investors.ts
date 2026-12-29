export const FOUNDER_TAGLINE =
  "Building interconnected digital ecosystems. Exploring the intersection of AI, blockchain, technology, education, and entrepreneurship.";

export const FOUNDER_BIO = {
  name: "Skyler Blue Spillers",
  title: "Founder & Ecosystem Architect of SKYCOIN4444",
  bio: "Skyler Blue Spillers is an entrepreneur, technology innovator, creative strategist, and ecosystem builder developing an interconnected digital ecosystem focused on technology, artificial intelligence, blockchain, education, finance, and social impact.",
  chips: [
    "Entrepreneur & Founder",
    "Ecosystem Architect",
    "AI & Technology Strategist",
    "Blockchain and Web3 Enthusiast",
    "Software & DevOps Development",
    "Creative Strategist",
    "Education & Social Impact Advocate",
  ],
  vision:
    "Skycoin4444 represents the broader vision: bringing together AI, learning, gaming, community, social networking, marketplace services, digital identity, and experimental Web3 technology.",
  tagline: FOUNDER_TAGLINE,
  links: [
    "https://skycoin4444.com",
    "https://github.com/blueskyler-a444a/production-skycoin4444",
  ],
} as const;

export const INVESTOR_DISCLAIMER =
  "This page is product information, not an offer to sell securities, tokens, or investment contracts. No projection on this page is actual revenue. SKY444T is a Sepolia testnet utility credit. Financial features stay gated by ENABLE_FINANCIAL_FEATURES. TRUMP and DOGE are independent external assets with no affiliation.";

export const INVESTOR_REVENUE_STREAMS = [
  { id: "marketplace", name: "Marketplace commissions", note: "44% administrator / 56% supplier is a calculation demo until payouts are independently verified." },
  { id: "hope-premium", name: "HOPE premium (Sky Plus)", note: "Higher HOPE AI budget via Stripe TEST-mode subscriptions. Cancel anytime." },
  { id: "paid-courses", name: "Paid Sky School courses", note: "Paywall hooks only. Core lessons stay free." },
  { id: "premium-community", name: "Premium community", note: "Optional badges and community extras for Sky Plus." },
  { id: "game-extras", name: "Optional game extras", note: "Cosmetic or convenience extras. No cash-out." },
  { id: "api", name: "API integrations", note: "Read-only developer API with per-key rate limits." },
] as const;

export const INVESTOR_REVENUE_LABEL = "potential revenue streams, not guaranteed income";

export type InvestorStageId = "developing" | "technically-complete" | "commercially-established";

export type InvestorMetricsSnapshot = {
  signups: number | null;
  dau: number | null;
  wau: number | null;
  orders: number | null;
  charityTotal: number | null;
};

export function formatInvestorMetric(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "n/a";
  return String(value);
}

export function resolveInvestorStage(metrics: InvestorMetricsSnapshot): {
  current: InvestorStageId;
  stages: Array<{ id: InvestorStageId; label: string; reached: boolean }>;
} {
  const technicallyComplete = (metrics.signups ?? 0) > 0 && (metrics.orders ?? 0) >= 0;
  const commerciallyEstablished = (metrics.dau ?? 0) >= 50 && (metrics.orders ?? 0) >= 20;
  const current: InvestorStageId = commerciallyEstablished
    ? "commercially-established"
    : technicallyComplete
      ? "technically-complete"
      : "developing";
  return {
    current,
    stages: [
      { id: "developing", label: "Developing", reached: true },
      { id: "technically-complete", label: "Technically complete", reached: technicallyComplete || commerciallyEstablished },
      { id: "commercially-established", label: "Commercially established", reached: commerciallyEstablished },
    ],
  };
}

export const INVESTOR_ROADMAP = [
  { item: "Email and PGP sign-in", status: "Live" },
  { item: "HOPE AI hub with site tools", status: "Beta" },
  { item: "First-user onboarding and dashboard", status: "Beta" },
  { item: "Sky Plus TEST subscriptions", status: "Beta" },
  { item: "Read-only developer API", status: "Beta" },
  { item: "Verified payouts and live financial rails", status: "Planned" },
] as const;
