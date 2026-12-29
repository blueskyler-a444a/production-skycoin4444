export const SKY444T_UTILITY_CREDIT_USD = 0.44;

export const GROWTH_DISCLAIMER =
  "SKY444T is a closed-loop in-app utility credit modeled at $0.44. The Ethereum Sepolia testnet token remains a $0-value sandbox credit. It is not cash, cannot be cashed out, and is not an investment or security.";

export const COMMUNITY_REWARDS_POOL = 250_000;
export const REFERRAL_BONUS_REFERRER = 20;
export const REFERRAL_BONUS_REFEREE = 10;
export const AFFILIATE_COMMISSION_BPS = 500;
export const ZAP_PRESETS = [1, 5, 10, 25] as const;
export const ZAP_CREATOR_BPS = 9000;
export const ZAP_CHARITY_BPS = 500;
export const ZAP_PLATFORM_BPS = 500;
export const PRO_MEMBER_PRICE_SKY444T = 44;
export const PRO_MEMBER_PRICE_CENTS = 1936;
export const HOPE_AI_CREDIT_PACKS = [
  { id: "spark", credits: 10, sky444t: 5 },
  { id: "focus", credits: 25, sky444t: 12 },
  { id: "studio", credits: 60, sky444t: 25 },
] as const;

export const CHARITY_MILESTONES = [
  { id: "first-light", label: "First Light", target: 100, summary: "Community sandbox charity impact reaches 100 points." },
  { id: "block-party", label: "Block Party", target: 500, summary: "Wagers, zaps, and shop splits push the pool to 500 points." },
  { id: "city-grid", label: "City Grid", target: 2_000, summary: "A city-scale community impact milestone." },
  { id: "open-sky", label: "Open Sky", target: 10_000, summary: "Long-horizon community charity milestone." },
] as const;

export type ZapTargetType = "board" | "social" | "video" | "tutor";
export type QualifyingReferralAction = "dailyQuest" | "charityWager" | "superShop";
export type AffiliateSpendKind = "superShop" | "skySchoolPro" | "hopeAiCredits";
export type NotificationKind =
  | "deadDrop"
  | "boardQuote"
  | "wagerWin"
  | "referralSignup"
  | "affiliatePayout"
  | "streakAtRisk"
  | "shopOrder"
  | "priceAlert"
  | "memeTip"
  | "directMessage"
  | "missedCall"
  | "conversationRequest"
  | "friendRequest";

export function shortFingerprint(fingerprint: string | null | undefined): string | null {
  if (!fingerprint) return null;
  const clean = fingerprint.replace(/\s/g, "").toUpperCase();
  if (clean.length < 8) return null;
  return clean.slice(0, 8);
}

export function normalizeReferralRef(value: string | null | undefined): string | null {
  if (!value) return null;
  const clean = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (clean.length < 6 || clean.length > 16) return null;
  return clean;
}

export function splitZap(amount: number): { creator: number; charity: number; platform: number } {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error("Zap amount must be a positive whole SKY444T value.");
  }
  let charity = Math.floor((amount * ZAP_CHARITY_BPS) / 10_000);
  let platform = Math.floor((amount * ZAP_PLATFORM_BPS) / 10_000);
  if (amount >= 10 && charity === 0) charity = 1;
  if (amount >= 10 && platform === 0) platform = 1;
  if (charity + platform >= amount) {
    charity = 0;
    platform = 0;
  }
  const creator = amount - charity - platform;
  return { creator, charity, platform };
}

export function affiliateCommission(spend: number, platformTake: number): number {
  if (!Number.isInteger(spend) || spend < 1) return 0;
  const raw = Math.floor((spend * AFFILIATE_COMMISSION_BPS) / 10_000);
  return Math.max(0, Math.min(raw, Math.max(0, platformTake - 1)));
}

export function isZapTargetType(value: string): value is ZapTargetType {
  return value === "board" || value === "social" || value === "video" || value === "tutor";
}

export function isHopeAiCreditPack(value: string): value is (typeof HOPE_AI_CREDIT_PACKS)[number]["id"] {
  return HOPE_AI_CREDIT_PACKS.some((pack) => pack.id === value);
}
