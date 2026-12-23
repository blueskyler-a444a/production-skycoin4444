import { SKY444T_TOKEN } from "./sky444t-treasury";

export const SPRINT82_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Squad turf scores, co-op mystery chests, micro-bounty escrow, and impact receipts move in-app SKY444T utility credits on the sandbox ledger. They are not cash, not a verified charitable donation, and not a $0.44 cash-out. Modeled utility credit remains $0.44 per SKY444T for platform spends; Sepolia testnet value remains $0.`;

export const SQUAD_MEMBER_CAP = 5;
export const SQUAD_TAG_PATTERN = /^[A-Z0-9]{4}$/;
export const SQUAD_CROWN_TOP_N = 3;
export const SQUAD_CROWN_XP_MULTIPLIER = 1.25;
export const SQUAD_CROWN_XP_MULTIPLIER_BPS = 12500;

export const SQUAD_SCORE_WEIGHTS = {
  tip: 1,
  game: 2,
  lesson: 8,
  charity: 1,
  chest: 5,
  bounty: 3,
} as const;

export type SquadScoreSource = keyof typeof SQUAD_SCORE_WEIGHTS;

export const CHEST_TTL_MS = 10 * 60 * 1000;
export const CHEST_REQUIRED_CLAIMS = 3;
export const CHEST_DAILY_CREATE_LIMIT = 3;
export const CHEST_DAILY_CLAIM_LIMIT = 8;
export const CHEST_REWARD_SKY444T = 15;
export const CHEST_REWARD_IMPACT = 10;
export const CHEST_NEW_ACCOUNT_MS = 30 * 60 * 1000;

export const BOUNTY_CATEGORIES = [
  { id: "code-help", label: "Code Help" },
  { id: "design-logos", label: "Design & Logos" },
  { id: "tutoring", label: "Tutoring" },
  { id: "shoutouts-promo", label: "Shoutouts & Promo" },
  { id: "creative", label: "Creative" },
  { id: "community-good", label: "Community Good" },
] as const;

export type BountyCategoryId = (typeof BOUNTY_CATEGORIES)[number]["id"];

export const BOUNTY_HELPER_BPS = 8500;
export const BOUNTY_CHARITY_BPS = 1000;
export const BOUNTY_PLATFORM_BPS = 500;
export const BOUNTY_MIN_REWARD = 10;
export const BOUNTY_MAX_REWARD = 5000;

export const IMPACT_CATEGORIES = [
  { id: "youth-education", label: "Youth & Education" },
  { id: "community-relief", label: "Community Relief" },
  { id: "open-tech-accessibility", label: "Open Tech & Accessibility" },
  { id: "mistake-jar-redemption", label: "Mistake Jar Redemption" },
  { id: "arcade-tips", label: "Arcade & Tips" },
] as const;

export type ImpactCategoryId = (typeof IMPACT_CATEGORIES)[number]["id"];

export const IMPACT_REGIONS = [
  { id: "na", label: "North America", lat: 39.8, lng: -98.6 },
  { id: "latam", label: "Latin America", lat: -14.2, lng: -51.9 },
  { id: "eu", label: "Europe", lat: 54.5, lng: 15.3 },
  { id: "africa", label: "Africa", lat: 1.6, lng: 17.3 },
  { id: "mena", label: "Middle East", lat: 29.3, lng: 42.5 },
  { id: "asia", label: "Asia Pacific", lat: 34.0, lng: 100.6 },
] as const;

export type ImpactRegionId = (typeof IMPACT_REGIONS)[number]["id"];

export function isBountyCategory(value: string): value is BountyCategoryId {
  return BOUNTY_CATEGORIES.some((category) => category.id === value);
}

export function isImpactCategory(value: string): value is ImpactCategoryId {
  return IMPACT_CATEGORIES.some((category) => category.id === value);
}

export function splitBountyEscrow(reward: number) {
  if (!Number.isInteger(reward) || reward < 1) {
    throw new Error("Bounty reward must be a positive whole SKY444T amount.");
  }
  const helper = Math.floor((reward * BOUNTY_HELPER_BPS) / 10_000);
  const charity = Math.floor((reward * BOUNTY_CHARITY_BPS) / 10_000);
  const platform = reward - helper - charity;
  return { reward, helper, charity, platform };
}

export function squadScorePoints(source: SquadScoreSource, amount: number) {
  const weight = SQUAD_SCORE_WEIGHTS[source] ?? 1;
  return Math.max(1, Math.round(Math.max(0, amount) * weight));
}

export function mapCauseToImpactCategory(causeId: string, source = ""): ImpactCategoryId {
  const key = `${causeId} ${source}`.toLowerCase();
  if (/(mistake|jar|redeem)/.test(key)) return "mistake-jar-redemption";
  if (/(access|open-tech|a11y|school|lesson|education|stem)/.test(key)) {
    return key.includes("education") || key.includes("school") || key.includes("lesson") || key.includes("stem")
      ? "youth-education"
      : "open-tech-accessibility";
  }
  if (/(tip|arcade|game|wager|gaming)/.test(key)) return "arcade-tips";
  if (/(education)/.test(key)) return "youth-education";
  return "community-relief";
}

export function mapCauseToImpactRegion(causeId: string, source = ""): (typeof IMPACT_REGIONS)[number] {
  const key = `${causeId}:${source}`;
  let hash = 0;
  for (const char of key) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return IMPACT_REGIONS[hash % IMPACT_REGIONS.length];
}

export function canonicalImpactPayload(input: {
  batchId: string;
  category: string;
  regionId: string;
  amountSky444t: number;
  impactPoints: number;
  signedAt: string;
}) {
  return JSON.stringify({
    batchId: input.batchId,
    category: input.category,
    regionId: input.regionId,
    amountSky444t: input.amountSky444t,
    impactPoints: input.impactPoints,
    signedAt: input.signedAt,
    unit: "SKY444T",
    sandbox: true,
  });
}
