import { SKY444T_TOKEN } from "./sky444t-treasury";

export const SPEED_DATING_ROUND_MS = 3 * 60 * 1000;
export const SPEED_DATING_EXTEND_MS = 3 * 60 * 1000;
export const SPEED_DATING_MAX_EXTENDS = 1;
export const ICEBREAKER_TIP_AMOUNT_SKY444T = 5;

export const ICEBREAKER_CREATOR_BPS = 8500;
export const ICEBREAKER_CHARITY_BPS = 1000;
export const ICEBREAKER_PLATFORM_BPS = 500;

export const WISHLIST_CHARITY_BPS = 1000;
export const WISHLIST_MAX_ITEMS = 24;

export const TIP_GOAL_MIN_TARGET = 10;
export const TIP_GOAL_MAX_TARGET = 100_000;

export const EASTER_EGG_KEYS = ["kids", "kaylee"] as const;
export type EasterEggKey = (typeof EASTER_EGG_KEYS)[number];

export const KIDS_BADGE = "Little Legend / 4444 Family Star";
export const KAYLEE_BADGE = "Good Karma Aurora";

export const SPEED_DATING_ICEBREAKERS = [
  "What tiny kindness made your week better?",
  "If we had three minutes in a neon arcade, which game would you pick?",
  "What song feels like a late-night drive?",
  "Coffee, tea, or something stranger?",
  "What are you building or learning right now?",
  "A perfect Saturday looks like…",
  "What cause would you spoil a stranger for?",
  "If this round becomes a match, where should the first chat start?",
] as const;

export const SPRINT80_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Speed-dating icebreaker tips, wishlist gifts, and tip-goal contributions move in-app SKY444T utility credits on the sandbox ledger. They are not cash, not a paid dating service, and not a fiat donation.`;

export const SPEED_DATING_DISCLOSURE =
  "Speed-Dating Roulette is an opt-in 18+ consensual social round. A 3-minute chat is not a guaranteed date. Mutual Match unlocks a private Messages thread. SKY444T remains a $0-value Sepolia testnet utility credit.";

export const WISHLIST_PRIVACY_DISCLOSURE =
  "Spoil from Shop sends a Super Shop item to the recipient. The buyer never sees the recipient shipping address. Fulfillment stays in /admin. 10% of the SKY444T gift routes to Charity Impact. SKY444T remains a $0-value sandbox utility credit.";

function assertWholeAmount(amount: number, label: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error(`${label} must be a positive whole SKY444T amount.`);
  }
}

function bpsOf(amount: number, bps: number) {
  return Math.floor((amount * bps) / 10_000);
}

export function splitIcebreakerTip(amount: number) {
  assertWholeAmount(amount, "Icebreaker tip");
  const creator = bpsOf(amount, ICEBREAKER_CREATOR_BPS);
  const charity = bpsOf(amount, ICEBREAKER_CHARITY_BPS);
  const platform = Math.max(0, amount - creator - charity);
  return {
    amount,
    creator,
    charity,
    platform,
    creatorBps: ICEBREAKER_CREATOR_BPS,
    charityBps: ICEBREAKER_CHARITY_BPS,
    platformBps: ICEBREAKER_PLATFORM_BPS,
  };
}

export function splitWishlistGift(amount: number) {
  assertWholeAmount(amount, "Wishlist gift");
  const charity = bpsOf(amount, WISHLIST_CHARITY_BPS);
  const platform = Math.max(0, amount - charity);
  return { amount, charity, platform, charityBps: WISHLIST_CHARITY_BPS, platformBps: 10_000 - WISHLIST_CHARITY_BPS };
}

export function pickIcebreaker(seed: number) {
  const index = Math.abs(seed) % SPEED_DATING_ICEBREAKERS.length;
  return SPEED_DATING_ICEBREAKERS[index];
}

export function remainingMs(endsAt: Date | string | number, now = Date.now()) {
  const end = endsAt instanceof Date ? endsAt.getTime() : new Date(endsAt).getTime();
  return Math.max(0, end - now);
}

export function isEasterEggKey(value: string): value is EasterEggKey {
  return (EASTER_EGG_KEYS as readonly string[]).includes(value);
}

const CONTACT_PATTERN =
  /(?:\+?\d[\d\s().-]{7,}\d)|(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})|(?:\b\d{1,5}\s+[A-Za-z0-9.'-]+\s+(?:st|street|ave|avenue|rd|road|blvd|lane|ln|drive|dr)\b)/gi;

export function containsPersonalContact(value: string | null | undefined) {
  if (!value) return false;
  CONTACT_PATTERN.lastIndex = 0;
  return CONTACT_PATTERN.test(value);
}

export function stripPersonalContact(value: string | null | undefined) {
  if (!value) return "";
  return value.replace(CONTACT_PATTERN, "[redacted]").replace(/\s+/g, " ").trim();
}

export function publicEasterEggCopy(input: {
  title: string;
  dedication: string;
  kidsNames?: string | null;
  customNotes?: string | null;
}) {
  return {
    title: stripPersonalContact(input.title).slice(0, 160),
    dedication: stripPersonalContact(input.dedication).slice(0, 1200),
    kidsNames: stripPersonalContact(input.kidsNames ?? "").slice(0, 240),
    customNotes: stripPersonalContact(input.customNotes ?? "").slice(0, 800),
  };
}

export const DEFAULT_EASTER_EGGS = {
  kids: {
    eggKey: "kids" as const,
    enabled: true,
    title: "Built for My Kids — Always Proud of You",
    dedication:
      "This little constellation is for my kids. You are brave, curious, and already legendary. Keep shining, keep asking questions, and know that I am always proud of you.",
    kidsNames: "Little Legends",
    customNotes: "Tap a shooting star. Collect the 4444 Family Star badge.",
    badgeLabel: KIDS_BADGE,
  },
  kaylee: {
    eggKey: "kaylee" as const,
    enabled: true,
    title: "For Kaylee — Gratitude, Growth & Good Memories",
    dedication:
      "This keepsake honors a chapter we shared with gratitude. Thank you for the good memories, the growth, and the kindness. Wishing you peace, joy, and bright days ahead.",
    kidsNames: "",
    customNotes: "A quiet aurora, a respectful thank-you, and an optional gift of good karma to charity.",
    badgeLabel: KAYLEE_BADGE,
  },
} as const;

export function matchEasterEggTrigger(raw: string): EasterEggKey | null {
  const normalized = raw.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return null;
  if (normalized === "4444kids" || normalized === "for my kids" || normalized.includes("for my kids") || normalized === "4444 kids") {
    return "kids";
  }
  if (
    normalized === "kaylee" ||
    normalized === "kaylee4444" ||
    normalized === "for kaylee" ||
    normalized.includes("for kaylee") ||
    normalized.includes("kaylee4444")
  ) {
    return "kaylee";
  }
  return null;
}
