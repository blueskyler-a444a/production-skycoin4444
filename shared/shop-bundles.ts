import { getDropshipProduct, retailPriceCents } from "./dropship-catalog";

export const BUNDLE_DISCOUNT_BPS = 1200; // 12%

export type ShopBundle = {
  id: string;
  title: string;
  description: string;
  skus: string[];
  discountBps: number;
  shippingEstimateCents: number;
  shippingNote: string;
};

export const SHOP_BUNDLES: ShopBundle[] = [
  {
    id: "home-office-upgrade",
    title: "Home Office Upgrade",
    description: "Laptop backpack, blue-light glasses, USB-C cable 3-pack, and a phone stand charging pad for a clean desk.",
    skus: ["DS-BAG-LAPTOP", "DS-GL-BLUE", "DS-EL-CABLE", "DS-EL-STAND"],
    discountBps: BUNDLE_DISCOUNT_BPS,
    shippingEstimateCents: 899,
    shippingNote: "Combined supplier shipping estimate for one US parcel. Final postage is confirmed at admin fulfillment.",
  },
  {
    id: "gamer-desk-setup",
    title: "Gamer Desk Setup",
    description: "Wireless earbuds, phone stand, USB-C cables, and a stainless bottle for long sessions.",
    skus: ["DS-EL-BUDS", "DS-EL-STAND", "DS-EL-CABLE", "DS-ACC-BOTTLE"],
    discountBps: BUNDLE_DISCOUNT_BPS,
    shippingEstimateCents: 799,
    shippingNote: "Combined supplier shipping estimate. Unbranded electronics only.",
  },
  {
    id: "self-care-box",
    title: "Self-Care Box",
    description: "Knit beanie, canvas tote, insulated bottle, and canvas slip-ons for everyday errands.",
    skus: ["DS-ACC-BEANIE", "DS-ACC-TOTE", "DS-ACC-BOTTLE", "DS-SHOE-SLIP"],
    discountBps: 1000,
    shippingEstimateCents: 999,
    shippingNote: "Soft goods may ship in one combined parcel when the supplier can consolidate.",
  },
  {
    id: "kids-craft-box",
    title: "Kids Craft Box",
    description: "Canvas tote, drawstring gym bag, knit beanie, and a stainless bottle for school and weekend projects. Pair with the Kids Learning Activity Pack.",
    skus: ["DS-ACC-TOTE", "DS-BAG-GYM", "DS-ACC-BEANIE", "DS-ACC-BOTTLE"],
    discountBps: 1000,
    shippingEstimateCents: 749,
    shippingNote: "Physical craft-adjacent basics. Printable activities are sold separately as a digital Original.",
  },
];

export function getShopBundle(id: string) {
  return SHOP_BUNDLES.find((bundle) => bundle.id === id) ?? null;
}

// A bundle is quoteable only when its SKU mapping is non-empty, unique,
// and every referenced product has verified positive stock.
export function hasUniqueBundleSkus(skus: string[]) {
  return skus.length > 0 && new Set(skus).size === skus.length;
}

export function isBundleCatalogComplete(bundle: ShopBundle) {
  if (!hasUniqueBundleSkus(bundle.skus)) return false;
  return bundle.skus.every((sku) => {
    const product = getDropshipProduct(sku);
    return Boolean(product && Number.isSafeInteger(product.stock) && product.stock > 0);
  });
}

export function quoteBundle(bundle: ShopBundle) {
  const items = bundle.skus.map((sku) => {
    const product = getDropshipProduct(sku);
    if (!product || !Number.isSafeInteger(product.stock) || product.stock <= 0) {
      throw new Error(`Bundle ${bundle.id} references unavailable SKU ${sku}`);
    }
    return product;
  });
  const retailSubtotalCents = items.reduce((sum, item) => sum + item.retailPriceCents, 0);
  const supplierCostCents = items.reduce((sum, item) => sum + item.supplierCostCents, 0);
  const discountCents = Math.round((retailSubtotalCents * bundle.discountBps) / 10_000);
  const bundlePriceCents = Math.max(1, retailSubtotalCents - discountCents);
  return {
    bundleId: bundle.id,
    items: items.map((item) => ({
      sku: item.sku,
      title: item.title,
      retailPriceCents: item.retailPriceCents,
    })),
    retailSubtotalCents,
    supplierCostCents,
    discountBps: bundle.discountBps,
    discountCents,
    bundlePriceCents,
    shippingEstimateCents: bundle.shippingEstimateCents,
    estimatedTotalCents: bundlePriceCents + bundle.shippingEstimateCents,
    markupCheckCents: retailPriceCents(supplierCostCents),
  };
}

export function listQuotedBundles() {
  return SHOP_BUNDLES
    .filter(isBundleCatalogComplete)
    .map((bundle) => ({ ...bundle, quote: quoteBundle(bundle) }));
}
