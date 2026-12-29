import { isDhgateSupplierUrl } from "./dropship-catalog";
import { assertUnbrandedListing } from "./brand-blocklist";

export const DHGATE_IMAGE_HOSTS = [
  "image.dhgate.com",
  "www.dhresource.com",
  "dhresource.com",
  "img.dhresource.com",
  "img4.dhresource.com",
] as const;

export type DhgateImportVariant = {
  name: string;
  sku?: string;
  priceCents?: number;
};

export type DhgateParsedListing = {
  sourceUrl: string;
  itemCode: string | null;
  title: string;
  description: string;
  priceCents: number | null;
  currency: "USD";
  variants: DhgateImportVariant[];
  imageUrls: string[];
  brand: string | null;
};

const PRODUCT_PATH = /^\/product\/[^/]+\/(\d+)\.html$/i;

export function extractDhgateItemCode(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(PRODUCT_PATH);
    if (match?.[1]) return match[1];
    const queryCode = parsed.searchParams.get("itemcode") || parsed.searchParams.get("itemCode");
    if (queryCode && /^\d{6,}$/.test(queryCode)) return queryCode;
    return null;
  } catch {
    return null;
  }
}

export function isDhgateProductPageUrl(url: string): boolean {
  if (!isDhgateSupplierUrl(url.split("?")[0] ?? url) && !isDhgateSupplierUrl(url)) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") return false;
      if (parsed.hostname !== "www.dhgate.com" && parsed.hostname !== "dhgate.com") return false;
    } catch {
      return false;
    }
  }
  return Boolean(extractDhgateItemCode(url));
}

export function isAllowedDhgateImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    return (DHGATE_IMAGE_HOSTS as readonly string[]).includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function canonicalizeDhgateImageUrl(url: string): string {
  const parsed = new URL(url);
  parsed.protocol = "https:";
  return parsed.toString();
}

function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

function parsePriceToCents(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const match = raw.replace(/,/g, "").match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const cents = Math.round(Number(match[1]) * 100);
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function parseDhgateListingHtml(html: string, sourceUrl: string): DhgateParsedListing {
  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i) ||
    html.match(/"productName"\s*:\s*"([^"]+)"/i) ||
    html.match(/"itemName"\s*:\s*"([^"]+)"/i);
  const descriptionMatch =
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/"shortDesc"\s*:\s*"([^"]+)"/i);
  const priceMatch =
    html.match(/"price"\s*:\s*"?(?:US\s*)?\$?(\d+(?:\.\d{1,2})?)"?/i) ||
    html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/US\s*\$\s*(\d+(?:\.\d{1,2})?)/i);
  const brandMatch =
    html.match(/"brand"\s*:\s*"([^"]+)"/i) ||
    html.match(/itemprop=["']brand["'][^>]*content=["']([^"']+)["']/i);

  const imageUrls = unique(
    [
      ...html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi),
      ...html.matchAll(/https?:\/\/(?:image\.dhgate\.com|www\.dhresource\.com|dhresource\.com|img\.dhresource\.com)\/[^"'\\\s>]+/gi),
    ]
      .map((match) => decodeHtml(match[1] ?? match[0] ?? ""))
      .filter((url) => isAllowedDhgateImageUrl(url))
      .map(canonicalizeDhgateImageUrl),
  ).slice(0, 12);

  const variants: DhgateImportVariant[] = [];
  for (const match of html.matchAll(/"attrValName"\s*:\s*"([^"]+)"/gi)) {
    variants.push({ name: decodeHtml(match[1]) });
  }

  const title = decodeHtml(titleMatch?.[1] ?? "").replace(/\s*[|\-–].*DHgate.*$/i, "").trim();
  return {
    sourceUrl,
    itemCode: extractDhgateItemCode(sourceUrl),
    title,
    description: decodeHtml(descriptionMatch?.[1] ?? title),
    priceCents: parsePriceToCents(priceMatch?.[1] ?? null),
    currency: "USD",
    variants: variants.slice(0, 40),
    imageUrls,
    brand: brandMatch?.[1] ? decodeHtml(brandMatch[1]) : null,
  };
}

type ProductApiShape = {
  product?: Record<string, unknown>;
  itemBase?: Record<string, unknown>;
  itemImgList?: Array<Record<string, unknown>>;
  itemSkuList?: Array<Record<string, unknown>>;
  [key: string]: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function imageFromApiEntry(entry: Record<string, unknown>): string | null {
  const raw = asString(entry.imgUrl || entry.imageUrl || entry.url || entry.l_imgurl);
  if (!raw) return null;
  if (raw.startsWith("http")) return isAllowedDhgateImageUrl(raw) ? canonicalizeDhgateImageUrl(raw) : null;
  const path = raw.replace(/^\/+/, "");
  return `https://image.dhgate.com/${path}`;
}

export function parseDhgateProductApi(payload: unknown, sourceUrl: string): DhgateParsedListing {
  const root = asRecord(payload) as ProductApiShape | null;
  const product = asRecord(root?.product) ?? asRecord(root) ?? {};
  const itemBase = asRecord(product.itemBase) ?? asRecord(root?.itemBase) ?? product;
  const title = asString(itemBase.itemName || itemBase.productName || product.itemName || product.title);
  const description = asString(itemBase.shortDesc || itemBase.itemDesc || product.description || title);
  const brand = asString(itemBase.brandName || product.brand || "") || null;
  const priceRaw = itemBase.minPrice || itemBase.price || product.price || product.minPrice;
  const imgList = (Array.isArray(product.itemImgList) ? product.itemImgList : Array.isArray(root?.itemImgList) ? root?.itemImgList : []) as Array<Record<string, unknown>>;
  const skuList = (Array.isArray(product.itemSkuList) ? product.itemSkuList : Array.isArray(root?.itemSkuList) ? root?.itemSkuList : []) as Array<Record<string, unknown>>;

  const imageUrls = unique(
    imgList
      .map((entry) => imageFromApiEntry(entry))
      .filter((url): url is string => Boolean(url)),
  ).slice(0, 12);

  const variants = skuList.slice(0, 40).map((sku) => ({
    name: asString(sku.skuAttr || sku.skuCode || sku.inventory || "Variant"),
    sku: asString(sku.skuCode || sku.skuId || "") || undefined,
    priceCents: parsePriceToCents(asString(sku.retailPrice || sku.price || "")) ?? undefined,
  }));

  return {
    sourceUrl,
    itemCode: extractDhgateItemCode(sourceUrl) || asString(itemBase.itemCode || product.itemCode) || null,
    title,
    description,
    priceCents: parsePriceToCents(asString(priceRaw)),
    currency: "USD",
    variants,
    imageUrls,
    brand,
  };
}

export function reviewParsedListing(listing: DhgateParsedListing) {
  const brand = assertUnbrandedListing(listing);
  const errors: string[] = [];
  if (!listing.title) errors.push("Listing title is missing.");
  if (!isDhgateProductPageUrl(listing.sourceUrl) && !listing.itemCode) {
    errors.push("URL must be a DHgate product page with an item code.");
  }
  if (brand.blocked) {
    errors.push(`Brand blocklist matched: ${brand.matches.join(", ")}. Admin cannot publish branded or licensed goods.`);
  }
  return {
    ok: errors.length === 0,
    errors,
    brand,
    needsAdminReview: true as const,
  };
}
