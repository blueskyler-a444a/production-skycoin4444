import { sky444tShopPrice } from "./sky444t-treasury";
import { SUPER_SHOP_CATALOG } from "./super-shop-catalog";

export const GROUP_BUY_TIERS = [
  { minBuyers: 10, discountBps: 3000, charityMultiplier: 2, label: "10 buyers · 30% off + 2x charity" },
  { minBuyers: 5, discountBps: 2000, charityMultiplier: 1, label: "5 buyers · 20% off" },
  { minBuyers: 3, discountBps: 1000, charityMultiplier: 1, label: "3 buyers · 10% off" },
] as const;

export const FLASH_DROP_DISCLAIMER =
  "Flash Drops and Group-Buys use sandbox SKY444T utility credits ($0.44 modeled / $0 Sepolia testnet) or Stripe test checkout. Paid orders route to /admin fulfillment. Charity figures are modeled impact, not a live disbursement.";

export type GroupBuyTier = {
  minBuyers: number;
  discountBps: number;
  charityMultiplier: number;
  label: string;
};

export type FlashDropSeed = {
  slug: string;
  sku: string;
  title: string;
  blurb: string;
  stockTotal: number;
  durationHours: number;
  charityCauseId: string | null;
  charityAllocationBps: number;
};

export const FLASH_DROP_SEEDS: FlashDropSeed[] = [
  {
    slug: "obsidian-fido2-drop",
    sku: "SS-FIDO2-OBSIDIAN",
    title: "Obsidian FIDO2 Flash Drop",
    blurb: "Limited hardware keys. Countdown closes the drop even if stock remains.",
    stockTotal: 12,
    durationHours: 36,
    charityCauseId: null,
    charityAllocationBps: 0,
  },
  {
    slug: "faraday-sleeve-drop",
    sku: "SS-FARADAY-PHONE",
    title: "Faraday Sleeve Night Drop",
    blurb: "Travel privacy pouches with a live stock badge and sandbox checkout.",
    stockTotal: 18,
    durationHours: 24,
    charityCauseId: "clean-water",
    charityAllocationBps: 400,
  },
  {
    slug: "charity-water-drop",
    sku: "SS-CHARITY-WATER",
    title: "Clean Water Bundle Drop",
    blurb: "Charity supporter bundle. Remaining units drop with the timer.",
    stockTotal: 8,
    durationHours: 18,
    charityCauseId: "clean-water",
    charityAllocationBps: 2000,
  },
];

export const GROUP_BUY_SEEDS = [
  { sku: "SS-PGP-SMARTCARD", title: "CipherKey Smartcard Group-Buy" },
  { sku: "SS-FIDO2-OBSIDIAN", title: "Obsidian FIDO2 Group-Buy" },
  { sku: "SS-CHARITY-WATER", title: "Clean Water Bundle Group-Buy" },
] as const;

export function catalogProduct(sku: string) {
  return SUPER_SHOP_CATALOG.find((item) => item.sku === sku) ?? null;
}

export function groupBuyTierFor(buyerCount: number): GroupBuyTier {
  const count = Math.max(0, Math.floor(buyerCount));
  const match = GROUP_BUY_TIERS.find((tier) => count >= tier.minBuyers);
  return match ?? { minBuyers: 0, discountBps: 0, charityMultiplier: 1, label: "Recruit friends to unlock 10% off" };
}

export function nextGroupBuyTier(buyerCount: number): GroupBuyTier | null {
  const count = Math.max(0, Math.floor(buyerCount));
  const upcoming = [...GROUP_BUY_TIERS].reverse().find((tier) => count < tier.minBuyers);
  return upcoming ?? null;
}

export function applyDiscountBps(amount: number, discountBps: number): number {
  if (!Number.isInteger(amount) || amount < 1) return 0;
  const bps = Math.max(0, Math.min(9000, Math.floor(discountBps)));
  return Math.max(1, Math.round(amount * (10_000 - bps) / 10_000));
}

export function groupBuyQuote(sku: string, buyerCount: number) {
  const product = catalogProduct(sku);
  if (!product) return null;
  const tier = groupBuyTierFor(buyerCount);
  const listSky444t = sky444tShopPrice(product.priceCents);
  const payableSky444t = applyDiscountBps(listSky444t, tier.discountBps);
  const baseCharityPoints = product.charityCauseId
    ? Math.max(1, Math.round(product.priceCents * product.charityAllocationBps / 10_000 / 10))
    : 0;
  return {
    sku,
    title: product.title,
    listPriceCents: product.priceCents,
    listSky444t,
    payableSky444t,
    discountBps: tier.discountBps,
    charityMultiplier: tier.charityMultiplier,
    charityPoints: baseCharityPoints * tier.charityMultiplier,
    charityCauseId: product.charityCauseId,
    tier,
    nextTier: nextGroupBuyTier(buyerCount),
    buyersNeededForNext: nextGroupBuyTier(buyerCount)
      ? Math.max(0, (nextGroupBuyTier(buyerCount)?.minBuyers ?? 0) - buyerCount)
      : 0,
  };
}

export function flashDropQuote(sku: string, priceCents?: number) {
  const product = catalogProduct(sku);
  const cents = priceCents ?? product?.priceCents ?? 0;
  return {
    sku,
    title: product?.title ?? sku,
    priceCents: cents,
    sky444t: sky444tShopPrice(Math.max(44, cents)),
  };
}

export function remainingMs(endsAt: Date | string | number, now = Date.now()): number {
  const end = endsAt instanceof Date ? endsAt.getTime() : new Date(endsAt).getTime();
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, end - now);
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function isFlashDropLive(input: { startsAt: Date | string; endsAt: Date | string; stockRemaining: number; status?: string }, now = Date.now()) {
  if (input.status && input.status !== "live") return false;
  const start = new Date(input.startsAt).getTime();
  const end = new Date(input.endsAt).getTime();
  return Number.isFinite(start) && Number.isFinite(end) && now >= start && now < end && input.stockRemaining > 0;
}

export function makeInviteCode(seed: string): string {
  const cleaned = seed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `GB${cleaned.slice(0, 10).padEnd(8, "4")}`;
}
