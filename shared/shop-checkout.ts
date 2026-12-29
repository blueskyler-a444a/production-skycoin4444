import { DROPSHIP_CATALOG, getDropshipProduct, sky444tDropshipPrice, type DropshipProduct } from "./dropship-catalog";
import { importedShopImage } from "./dhgate-shop-imports";
import { SUPER_SHOP_CATALOG, type SuperShopProduct } from "./super-shop-catalog";
import { sky444tShopPrice } from "./sky444t-treasury";

export const SHOP_CART_STORAGE_KEY = "sky4444.shop.cart.v1";
export const SHOP_GUEST_ORDER_TOKENS_KEY = "sky4444.shop.guestOrders.v1";
export const SHOP_MAX_LINE_QTY = 10;
export const SHOP_FREE_SHIPPING_CENTS = 5000;
export const SHOP_US_SHIPPING_CENTS = 444;
export const SHOP_INTL_SHIPPING_CENTS = 1299;

export const SHOP_US_TAX_BPS: Record<string, number> = {
  AL: 400, AK: 0, AZ: 560, AR: 650, CA: 725, CO: 290, CT: 635, DE: 0, DC: 600, FL: 600,
  GA: 400, HI: 400, ID: 600, IL: 625, IN: 700, IA: 600, KS: 650, KY: 600, LA: 445, ME: 550,
  MD: 600, MA: 625, MI: 600, MN: 688, MS: 700, MO: 423, MT: 0, NE: 550, NV: 685, NH: 0,
  NJ: 663, NM: 513, NY: 400, NC: 475, ND: 500, OH: 575, OK: 450, OR: 0, PA: 600, RI: 700,
  SC: 600, SD: 450, TN: 700, TX: 625, UT: 485, VT: 600, VA: 530, WA: 650, WV: 600, WI: 500, WY: 400,
};

export type ShopCartLine = {
  sku: string;
  quantity: number;
  variant?: string;
};

export type ShopCatalogKind = "dropship" | "super-shop";

export type ShopSellable = {
  sku: string;
  title: string;
  description: string;
  category: string;
  kind: ShopCatalogKind;
  retailPriceCents: number;
  sky444tPrice: number;
  glyph: string;
  accent: string;
  stock: number;
  digital: boolean;
  image: string;
  gallery: string[];
  variants: string[];
};

export type ShopTotals = {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  sky444tAmount: number;
  taxLabel: string;
  shippingLabel: string;
};

const DIGITAL_CATEGORIES = new Set(["field-manuals", "digital-editions", "theme-packs", "open-source-bounties", "encrypted-tools"]);

export function shopProductImage(sku: string, view: "hero" | "detail" | "pack" = "hero"): string {
  const imported = importedShopImage(sku, view === "hero" ? "lg" : view === "detail" ? "md" : "sm");
  if (imported) return imported;
  return `/shop/${encodeURIComponent(sku)}-${view}.svg`;
}

export function variantsForCategory(category: string): string[] {
  if (category === "pants" || category === "shirts") return ["S", "M", "L", "XL"];
  if (category === "shoes") return ["8", "9", "10", "11", "12"];
  if (category === "belts") return ["32", "34", "36", "38"];
  if (category === "glasses") return ["Standard"];
  if (["security-hardware", "privacy-gear"].includes(category)) return ["Standard"];
  return ["One size"];
}

function dropshipSellable(product: DropshipProduct): ShopSellable {
  return {
    sku: product.sku,
    title: product.title,
    description: product.description,
    category: product.category,
    kind: "dropship",
    retailPriceCents: product.retailPriceCents,
    sky444tPrice: sky444tDropshipPrice(product.retailPriceCents),
    glyph: product.glyph,
    accent: product.accent,
    stock: product.stock,
    digital: false,
    image: shopProductImage(product.sku, "hero"),
    gallery: [shopProductImage(product.sku, "hero"), shopProductImage(product.sku, "detail"), shopProductImage(product.sku, "pack")],
    variants: variantsForCategory(product.category),
  };
}

function superShopSellable(product: SuperShopProduct): ShopSellable {
  const digital = DIGITAL_CATEGORIES.has(product.category);
  return {
    sku: product.sku,
    title: product.title,
    description: product.description,
    category: product.category,
    kind: "super-shop",
    retailPriceCents: product.priceCents,
    sky444tPrice: sky444tShopPrice(product.priceCents),
    glyph: product.glyph,
    accent: "#22d3ee",
    stock: product.stock,
    digital,
    image: shopProductImage(product.sku, "hero"),
    gallery: [shopProductImage(product.sku, "hero"), shopProductImage(product.sku, "detail"), shopProductImage(product.sku, "pack")],
    variants: variantsForCategory(product.category),
  };
}

export function getShopSellable(sku: string): ShopSellable | null {
  const dropship = getDropshipProduct(sku);
  if (dropship) return dropshipSellable(dropship);
  const shop = SUPER_SHOP_CATALOG.find((item) => item.sku === sku);
  return shop ? superShopSellable(shop) : null;
}

export function listShopSellables(): ShopSellable[] {
  return [...SUPER_SHOP_CATALOG.map(superShopSellable), ...DROPSHIP_CATALOG.map(dropshipSellable)];
}

export function relatedShopProducts(sku: string, limit = 4): ShopSellable[] {
  const current = getShopSellable(sku);
  if (!current) return [];
  return listShopSellables()
    .filter((item) => item.sku !== sku && (item.category === current.category || item.kind === current.kind))
    .slice(0, limit);
}

export function normalizeCartLine(line: ShopCartLine): ShopCartLine | null {
  const sku = String(line.sku ?? "").trim();
  const quantity = Math.floor(Number(line.quantity));
  if (!sku || !Number.isFinite(quantity) || quantity < 1) return null;
  const variant = String(line.variant ?? "").trim();
  return { sku, quantity: Math.min(SHOP_MAX_LINE_QTY, quantity), ...(variant ? { variant } : {}) };
}

export function cartLineKey(line: Pick<ShopCartLine, "sku" | "variant">): string {
  return `${line.sku}::${line.variant ?? ""}`;
}

export function mergeShopCarts(guest: ShopCartLine[], account: ShopCartLine[]): ShopCartLine[] {
  const merged = new Map<string, ShopCartLine>();
  for (const raw of [...account, ...guest]) {
    const line = normalizeCartLine(raw);
    if (!line) continue;
    const key = cartLineKey(line);
    const existing = merged.get(key);
    if (existing) existing.quantity = Math.min(SHOP_MAX_LINE_QTY, existing.quantity + line.quantity);
    else merged.set(key, { ...line });
  }
  return [...merged.values()];
}

export function estimateShippingCents(subtotalCents: number, country: string, digitalOnly: boolean): number {
  if (digitalOnly || subtotalCents <= 0) return 0;
  if (subtotalCents >= SHOP_FREE_SHIPPING_CENTS && country.trim().toUpperCase() === "US") return 0;
  return country.trim().toUpperCase() === "US" ? SHOP_US_SHIPPING_CENTS : SHOP_INTL_SHIPPING_CENTS;
}

export function estimateTaxCents(taxableCents: number, country: string, region: string): { taxCents: number; taxLabel: string } {
  if (taxableCents <= 0) return { taxCents: 0, taxLabel: "Tax estimate $0.00" };
  if (country.trim().toUpperCase() !== "US") {
    return { taxCents: 0, taxLabel: "Tax estimated at fulfillment for international orders" };
  }
  const code = region.trim().toUpperCase();
  const bps = SHOP_US_TAX_BPS[code];
  if (bps === undefined) return { taxCents: 0, taxLabel: "Enter a US state to estimate tax" };
  const taxCents = Math.round((taxableCents * bps) / 10_000);
  return { taxCents, taxLabel: `Estimated ${code} tax (${(bps / 100).toFixed(2)}%)` };
}

export function quoteShopTotals(
  lines: Array<ShopCartLine & { retailPriceCents?: number; sky444tPrice?: number; digital?: boolean }>,
  destination: { country?: string; region?: string } = {},
): ShopTotals {
  let subtotalCents = 0;
  let sky444tAmount = 0;
  let digitalOnly = lines.length > 0;
  for (const line of lines) {
    const product = getShopSellable(line.sku);
    const qty = Math.max(1, Math.min(SHOP_MAX_LINE_QTY, Math.floor(line.quantity)));
    const retail = line.retailPriceCents ?? product?.retailPriceCents ?? 0;
    const sky = line.sky444tPrice ?? product?.sky444tPrice ?? 0;
    subtotalCents += retail * qty;
    sky444tAmount += sky * qty;
    if (!(line.digital ?? product?.digital)) digitalOnly = false;
  }
  const country = destination.country?.trim() || "US";
  const region = destination.region?.trim() || "";
  const shippingCents = estimateShippingCents(subtotalCents, country, digitalOnly);
  const tax = estimateTaxCents(subtotalCents + shippingCents, country, region);
  return {
    subtotalCents,
    shippingCents,
    taxCents: tax.taxCents,
    totalCents: subtotalCents + shippingCents + tax.taxCents,
    sky444tAmount,
    taxLabel: tax.taxLabel,
    shippingLabel: shippingCents === 0 ? (digitalOnly ? "Digital delivery · no shipping" : "Free US shipping") : `Shipping estimate`,
  };
}

export function isStripeTestSecret(secret: string | undefined | null): boolean {
  const value = String(secret ?? "").trim();
  return value.startsWith("sk_test_");
}

export function isStripeLiveSecret(secret: string | undefined | null): boolean {
  return String(secret ?? "").trim().startsWith("sk_live_");
}

export function shopStripeMode(secret: string | undefined | null): "test" | "blocked-live" | "missing" {
  if (isStripeLiveSecret(secret)) return "blocked-live";
  if (isStripeTestSecret(secret)) return "test";
  return "missing";
}

export const SHOP_RETURNS_POLICY = {
  title: "Super Shop returns",
  windowDays: 30,
  summary: "Unbranded Super Shop goods can be returned within 30 days of delivery if unused and in original condition. Digital editions and opened hygiene items are final sale. Start a return from your order page or email support with the order number.",
};
