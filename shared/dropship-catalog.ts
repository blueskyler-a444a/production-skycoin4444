import { DHGATE_SHOP_IMPORTS } from "./dhgate-shop-imports";

export const DROPSHIP_MARKUP_MULTIPLIER = 1.44;
export const DROPSHIP_MARKUP_PERCENT = 44;

export const DROPSHIP_CATEGORIES = [
  { id: "pants", label: "Pants" },
  { id: "shoes", label: "Shoes" },
  { id: "belts", label: "Belts" },
  { id: "shirts", label: "Shirts" },
  { id: "accessories", label: "Accessories" },
  { id: "electronics", label: "Electronics" },
  { id: "glasses", label: "Glasses" },
  { id: "backpacks", label: "Backpacks" },
  { id: "bags", label: "Bags" },
  { id: "lights", label: "Lights & Room Glow" },
  { id: "phone-holders", label: "Phone Holders & Car Mounts" },
  { id: "chargers", label: "Chargers, Cables & Hubs" },
  { id: "audio", label: "Earbuds & Speakers" },
  { id: "desk", label: "Desk Organizers" },
  { id: "kitchen", label: "Kitchen Gadgets" },
  { id: "storage", label: "Storage & Organization" },
  { id: "fitness", label: "Fitness & Yoga" },
  { id: "pets", label: "Pet Supplies" },
  { id: "kids", label: "Kids Toys & Crafts" },
  { id: "decor", label: "Home Decor & Night Lights" },
  { id: "travel", label: "Travel Accessories" },
  { id: "car", label: "Car Accessories" },
  { id: "phone-cases", label: "Phone Cases" },
  { id: "gaming", label: "Gaming Accessories" },
  { id: "self-care", label: "Self-Care" },
  { id: "outdoor-camping", label: "Outdoor & Camping" },
  { id: "jewelry", label: "Jewelry" },
  { id: "party-decor", label: "Party & Holiday Decor" },
  { id: "office-school", label: "Office & School" },
  { id: "apparel-accessories", label: "Apparel Accessories" },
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
  bestSeller?: boolean;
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

function dhgateSearch(query: string): string {
  return `https://www.dhgate.com/wholesale/search.do?searchkey=${encodeURIComponent(query)}`;
}

function product(
  sku: string,
  title: string,
  description: string,
  category: DropshipCategoryId,
  supplierCostCents: number,
  searchQuery: string,
  glyph: string,
  accent: string,
  stock: number,
): DropshipProduct {
  return {
    sku,
    title,
    description,
    category,
    supplierCostCents,
    retailPriceCents: retailPriceCents(supplierCostCents),
    supplierUrl: dhgateSearch(searchQuery),
    supplierNotes: "Unbranded generic listing. Confirm size, color, and stock on the original DHgate search before purchasing for the buyer.",
    glyph,
    accent,
    stock,
    unbranded: true,
  };
}

export const DROPSHIP_CATALOG: DropshipProduct[] = [
  product("DS-PANT-CHINO", "Stretch chino work pants", "Unbranded mid-rise chinos with a little stretch for daily wear. No logos or designer marks.", "pants", 1800, "unbranded stretch chino pants", "PANT", "#22d3ee", 40),
  product("DS-PANT-JOGGER", "Fleece jogger pants", "Soft fleece joggers with elastic cuffs. Generic cut, no team or brand graphics.", "pants", 1600, "plain fleece jogger pants", "JOG", "#38bdf8", 36),
  product("DS-PANT-CARGO", "Cargo utility pants", "Cotton-blend cargo pants with roomy pockets. Unbranded workwear styling.", "pants", 2100, "unbranded cargo utility pants", "CRGO", "#67e8f9", 28),
  product("DS-SHOE-RUN", "Mesh running sneakers", "Lightweight mesh trainers with a cushioned sole. Generic athletic shape, no swoosh or wordmarks.", "shoes", 2400, "unbranded mesh running sneakers", "RUN", "#34d399", 32),
  product("DS-SHOE-SLIP", "Canvas slip-on shoes", "Simple canvas slip-ons for everyday errands. No printed logos.", "shoes", 1500, "plain canvas slip on shoes", "SLIP", "#6ee7b7", 44),
  product("DS-SHOE-HIKE", "Waterproof hiking shoes", "Ankle-height hikers with a grippy outsole. Unbranded outdoor pair.", "shoes", 3200, "unbranded waterproof hiking shoes", "HIKE", "#10b981", 22),
  product("DS-BELT-CANVAS", "Woven canvas belt", "Adjustable woven canvas belt with a plain metal buckle.", "belts", 700, "woven canvas belt unbranded", "BLT", "#fbbf24", 50),
  product("DS-BELT-DRESS", "Reversible dress belt", "Black/brown reversible dress belt with a simple buckle. No designer stamp.", "belts", 1100, "reversible dress belt unbranded", "DRS", "#f59e0b", 34),
  product("DS-BELT-STRETCH", "Elastic stretch belt", "Braided elastic belt that stretches with movement. Generic hardware.", "belts", 800, "elastic stretch belt unbranded", "ELS", "#fcd34d", 41),
  product("DS-SHIRT-TEE", "Heavyweight cotton tee", "Plain heavyweight cotton t-shirt. No graphics, no brand neck print.", "shirts", 900, "plain heavyweight cotton t-shirt", "TEE", "#a78bfa", 60),
  product("DS-SHIRT-OXFORD", "Oxford button-down shirt", "Classic oxford shirt with a button-down collar. Unbranded office staple.", "shirts", 1900, "plain oxford button down shirt", "OXF", "#c4b5fd", 30),
  product("DS-SHIRT-POLO", "Performance polo shirt", "Moisture-wicking polo with a plain placket. No embroidered logos.", "shirts", 1400, "plain performance polo shirt", "POLO", "#8b5cf6", 38),
  product("DS-ACC-BEANIE", "Knit beanie", "Rib-knit beanie in solid colors. No patches or wordmarks.", "accessories", 600, "plain knit beanie unbranded", "HAT", "#fb7185", 55),
  product("DS-ACC-TOTE", "Canvas tote bag", "Everyday canvas tote with reinforced handles. Blank front panel.", "accessories", 850, "plain canvas tote bag", "TOTE", "#f472b6", 48),
  product("DS-ACC-BOTTLE", "Stainless water bottle", "Insulated stainless bottle with a screw lid. No printed branding.", "accessories", 1200, "unbranded stainless water bottle", "BTL", "#e879f9", 42),
  product("DS-EL-CABLE", "USB-C charging cable 3-pack", "Generic USB-C cables for phones and small electronics. No branded packaging claims.", "electronics", 800, "usb-c charging cable 3 pack", "USB", "#22d3ee", 70),
  product("DS-EL-BUDS", "Wireless earbuds", "Basic wireless earbuds with a charging case. Generic consumer electronics.", "electronics", 1800, "generic wireless earbuds", "BUD", "#06b6d4", 26),
  product("DS-EL-STAND", "Phone stand charging pad", "Desktop phone stand with a wireless charging pad. Unbranded accessory.", "electronics", 1500, "phone stand wireless charging pad", "PAD", "#67e8f9", 33),
  product("DS-GL-SPORT", "Polarized sport sunglasses", "Wraparound sport sunglasses with polarized lenses. No luxury logos. Not prescription eyewear.", "glasses", 1100, "polarized sport sunglasses unbranded", "SUN", "#f97316", 37),
  product("DS-GL-BLUE", "Blue-light computer glasses", "Clear-lens computer glasses marketed for screen use. Fashion frames only; not medical devices.", "glasses", 900, "blue light computer glasses unbranded", "BLU", "#fb923c", 45),
  product("DS-GL-READ", "Folding reading glasses", "Compact folding readers in common strengths. Generic frames, not a medical exam.", "glasses", 700, "folding reading glasses unbranded", "READ", "#fdba74", 52),
  product("DS-BAG-DAY", "20L daypack", "Compact 20-liter daypack with a front pocket. Unbranded nylon shell.", "backpacks", 1700, "unbranded 20L daypack backpack", "DAY", "#818cf8", 29),
  product("DS-BAG-LAPTOP", "Laptop commute backpack", "Padded laptop backpack for commuting. Generic black/gray styling.", "backpacks", 2300, "unbranded laptop commute backpack", "LAP", "#6366f1", 24),
  product("DS-BAG-GYM", "Drawstring gym backpack", "Lightweight drawstring gym bag. No team logos.", "backpacks", 650, "plain drawstring gym backpack", "GYM", "#a5b4fc", 58),
  ...DHGATE_SHOP_IMPORTS.map((item) => ({
    sku: item.sku,
    title: item.title,
    description: item.description,
    category: item.category as DropshipCategoryId,
    supplierCostCents: item.supplierCostCents,
    retailPriceCents: item.retailPriceCents,
    listedRetailPriceCents: item.retailPriceCents,
    supplierUrl: item.supplierUrl,
    supplierNotes: `Supplier store ${item.supplierStore}. Order from the exact DHgate listing.${item.supplierUnit ? ` Unit: ${item.supplierUnit}.` : ""}`,
    glyph: item.glyph,
    accent: item.accent,
    stock: 25,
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
    bestSeller: Boolean(item.bestSeller),
  })),
];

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
