import { DHGATE_SHOP_IMPORTS } from "./dhgate-shop-imports";

export const DROPSHIP_MARKUP_MULTIPLIER = 1.44;
export const DROPSHIP_MARKUP_PERCENT = 44;

export const DROPSHIP_CATEGORIES = [
  { id: "belts", label: "Belts" },
  { id: "shoes", label: "Shoes" },
  { id: "pants", label: "Pants" },
  { id: "shirts", label: "Shirts" },
  { id: "watches", label: "Watches" },
  { id: "bags", label: "Bags" },
  { id: "accessories", label: "Accessories" },
] as const;

export type DropshipCategoryId = (typeof DROPSHIP_CATEGORIES)[number]["id"];

export const DROPSHIP_FULFILLMENT_STATUSES = [
  "pending",
  "ordered",
  "ordered_from_supplier",
  "shipped",
  "delivered",
  "refunded",
] as const;

export type DropshipFulfillmentStatus = (typeof DROPSHIP_FULFILLMENT_STATUSES)[number];

export const DROPSHIP_PAYMENT_METHODS = ["stripe", "sky444t", "crypto"] as const;
export type DropshipPaymentMethod = (typeof DROPSHIP_PAYMENT_METHODS)[number];

export const DROPSHIP_PAYMENT_STATUSES = [
  "pending_payment",
  "awaiting_tx_verification",
  "paid",
  "rejected",
] as const;
export type DropshipPaymentStatus = (typeof DROPSHIP_PAYMENT_STATUSES)[number];

export const CRYPTO_PAYMENT_TOKENS = ["ETH", "DOGE", "TRUMP", "USDC"] as const;
export type CryptoPaymentToken = (typeof CRYPTO_PAYMENT_TOKENS)[number];

export const DROPSHIP_RECEIVING_WALLET = "0x1cBC44D82d410CFbD6238CA2767345DD21316211";

/** Sandbox quote rates used only to display an exact crypto amount for admin verification. */
export const CRYPTO_SANDBOX_USD_RATES: Record<CryptoPaymentToken, number> = {
  ETH: 3000,
  DOGE: 0.15,
  TRUMP: 12,
  USDC: 1,
};

export type DropshipProduct = {
  sku: string;
  title: string;
  description: string;
  category: DropshipCategoryId;
  supplierCostCents: number;
  retailPriceCents: number;
  supplierUrl: string;
  supplierNotes: string;
  glyph: string;
  accent: string;
  stock: number;
  unbranded: true;
  listedRetailPriceCents?: number;
  priceFrom?: boolean;
  rating?: number | null;
  reviews?: number | null;
  sold?: number | null;
  freeShipping?: boolean;
  supplierStore?: string;
  supplierUnit?: string | null;
  image?: string;
  gallery?: string[];
};

export function retailPriceCents(supplierCostCents: number): number {
  if (!Number.isSafeInteger(supplierCostCents) || supplierCostCents < 1) {
    throw new Error("Supplier cost must be a positive integer in cents");
  }
  return Math.round(supplierCostCents * DROPSHIP_MARKUP_MULTIPLIER);
}

export function profitMarginCents(supplierCostCents: number, retailCents = retailPriceCents(supplierCostCents)): number {
  return retailCents - supplierCostCents;
}

export function sky444tDropshipPrice(retailCents: number): number {
  return Math.max(1, Math.round(retailCents / 44));
}

export function quoteCryptoAmount(retailCents: number, token: CryptoPaymentToken): string {
  const usd = retailCents / 100;
  const rate = CRYPTO_SANDBOX_USD_RATES[token];
  const amount = usd / rate;
  const digits = token === "USDC" ? 2 : token === "DOGE" || token === "TRUMP" ? 4 : 6;
  return amount.toFixed(digits);
}

const FASHION_CATEGORY_IDS = new Set<string>(DROPSHIP_CATEGORIES.map((item) => item.id));

/**
 * Only exact DHgate imports are eligible for this storefront. Do not create
 * placeholder products, prices, seller ratings, or stock counts here.
 * Categories without a verified imported listing remain empty until one is
 * reviewed and added to shared/dhgate-shop-imports.ts.
 */
export const DROPSHIP_CATALOG: DropshipProduct[] = DHGATE_SHOP_IMPORTS
  .filter((item) => FASHION_CATEGORY_IDS.has(item.category))
  .map((item) => ({
    sku: item.sku,
    title: item.title,
    description: item.description,
    category: item.category as DropshipCategoryId,
    supplierCostCents: item.supplierCostCents,
    retailPriceCents: item.retailPriceCents,
    listedRetailPriceCents: item.retailPriceCents,
    supplierUrl: item.supplierUrl,
    supplierNotes: `Supplier store ${item.supplierStore}. Confirm current price, variants, and availability on the exact DHgate listing before fulfillment.${item.supplierUnit ? ` Unit: ${item.supplierUnit}.` : ""}`,
    glyph: item.glyph,
    accent: item.accent,
    stock: 0,
    unbranded: true as const,
    priceFrom: item.priceFrom,
    rating: item.rating,
    reviews: item.reviews,
    sold: item.sold,
    freeShipping: item.freeShipping,
    supplierStore: item.supplierStore,
    supplierUnit: item.supplierUnit,
    image: item.image,
    gallery: item.gallery,
  }));

export function listDropshipCatalog(filter?: { query?: string; category?: string }) {
  const query = filter?.query?.trim().toLowerCase() ?? "";
  const category = filter?.category && filter.category !== "all" ? filter.category : null;
  return DROPSHIP_CATALOG.filter((item) => {
    if (category && item.category !== category) return false;
    if (!query) return true;
    return [item.sku, item.title, item.description, item.category].some((value) => value.toLowerCase().includes(query));
  });
}

export function getDropshipProduct(sku: string): DropshipProduct | null {
  return DROPSHIP_CATALOG.find((item) => item.sku === sku) ?? null;
}

export function categoryCoverage() {
  return DROPSHIP_CATEGORIES.map((category) => ({
    ...category,
    count: DROPSHIP_CATALOG.filter((item) => item.category === category.id).length,
  }));
}

export function isDhgateSupplierUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && (parsed.hostname === "www.dhgate.com" || parsed.hostname === "dhgate.com");
  } catch {
    return false;
  }
}

export function nextFulfillmentStatus(current: DropshipFulfillmentStatus): DropshipFulfillmentStatus | null {
  const index = DROPSHIP_FULFILLMENT_STATUSES.indexOf(current);
  if (index < 0 || index === DROPSHIP_FULFILLMENT_STATUSES.length - 1) return null;
  return DROPSHIP_FULFILLMENT_STATUSES[index + 1];
}
