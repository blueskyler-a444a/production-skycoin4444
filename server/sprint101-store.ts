import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import { platformRuntimeSettings } from "../drizzle/schema";
import { DROPSHIP_CATALOG, getDropshipProduct, retailPriceCents } from "@shared/dropship-catalog";
import { DHGATE_SHOP_IMPORTS } from "@shared/dhgate-shop-imports";
import { SKYCOIN_ORIGINALS, getSkycoinOriginal } from "@shared/skycoin-originals";
import { listQuotedBundles, getShopBundle, isBundleCatalogComplete, quoteBundle } from "@shared/shop-bundles";
import { DOWNLOAD_LINK_TTL_SECONDS, buildDownloadQuery } from "@shared/download-signing";
import { previewDhgateImport, getDhgateCredentialStatus } from "./dhgate-importer";
import { rehostProductImages, type ProductImageSet } from "./product-media";
import { persistOriginalFilesToStorage } from "./originals-files";
import { invokeLLM } from "./_core/llm";
import { isFinancialSandboxEnabled } from "@shared/sky444t-treasury";

type ImportDraft = {
  id: string;
  sku: string;
  sourceUrl: string;
  listing: unknown;
  status: "preview" | "published" | "rejected";
  createdAt: string;
};

type OriginalDraft = {
  id: string;
  title: string;
  body: string;
  status: "pending_review" | "approved" | "rejected";
  createdAt: string;
};

type Entitlement = {
  userId: number;
  sku: string;
  grantedAt: string;
  stripeSessionId?: string;
};

type Sprint101State = {
  media: Record<string, ProductImageSet>;
  listingUrls: Record<string, string>;
  importDrafts: ImportDraft[];
  originalDrafts: OriginalDraft[];
  unpublishedOriginals: string[];
  entitlements: Entitlement[];
};

const SETTING_KEY = "sprint101ShopState";

const memory: Sprint101State = {
  media: {},
  listingUrls: Object.fromEntries(DROPSHIP_CATALOG.map((item) => [item.sku, item.supplierUrl])),
  importDrafts: [],
  originalDrafts: [],
  unpublishedOriginals: [],
  entitlements: [],
};

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function seedImportedMedia() {
  for (const item of DHGATE_SHOP_IMPORTS) {
    if (memory.media[item.sku]) continue;
    memory.media[item.sku] = {
      sku: item.sku,
      sourceListingUrl: item.supplierUrl,
      attribution: `Supplier listing photos from ${item.supplierUrl}. Store ${item.supplierStore}. Rehosted as WebP for this SKU.`,
      images: [{
        sourceUrl: item.sourceImageUrl,
        sm: item.gallery[2] ?? item.image,
        md: item.gallery[1] ?? item.image,
        lg: item.gallery[0] ?? item.image,
      }],
      updatedAt: new Date().toISOString(),
    };
    memory.listingUrls[item.sku] = item.supplierUrl;
  }
}

async function loadState() {
  seedImportedMedia();
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(platformRuntimeSettings).where(eq(platformRuntimeSettings.settingKey, SETTING_KEY)).limit(1);
    if (!rows[0]?.settingValue) return null;
    try {
      return JSON.parse(rows[0].settingValue) as Sprint101State;
    } catch {
      return null;
    }
  }, null);
  if (stored) {
    memory.media = stored.media ?? {};
    memory.listingUrls = { ...memory.listingUrls, ...(stored.listingUrls ?? {}) };
    memory.importDrafts = stored.importDrafts ?? [];
    memory.originalDrafts = stored.originalDrafts ?? [];
    memory.unpublishedOriginals = stored.unpublishedOriginals ?? [];
    memory.entitlements = stored.entitlements ?? [];
  }
  seedImportedMedia();
}

async function saveState() {
  const settingValue = JSON.stringify(memory);
  await withDb(async (db) => {
    await db.insert(platformRuntimeSettings).values({ settingKey: SETTING_KEY, settingValue }).onDuplicateKeyUpdate({
      set: { settingValue },
    });
    return true;
  }, false);
}

function stripeTestClient() {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
  if (!key) return null;
  if (key.startsWith("sk_live_")) {
    throw new Error("Live Stripe keys are blocked. Use a Stripe test key (sk_test_).");
  }
  if (!key.startsWith("sk_test_")) {
    throw new Error("Stripe stays in TEST mode. STRIPE_SECRET_KEY must start with sk_test_.");
  }
  return new Stripe(key, { apiVersion: "2026-05-27.dahlia" as any });
}

export async function getDropshipMedia(sku: string) {
  await loadState();
  return memory.media[sku] ?? null;
}

export async function attachMediaToProducts<T extends { sku: string }>(products: T[]) {
  await loadState();
  return products.map((product) => {
    const media = memory.media[product.sku];
    const imported = DHGATE_SHOP_IMPORTS.find((item) => item.sku === product.sku);
    const images = media?.images?.length
      ? media.images
      : imported
        ? [{ sourceUrl: imported.sourceImageUrl, sm: imported.gallery[2], md: imported.gallery[1], lg: imported.gallery[0] }]
        : [];
    return {
      ...product,
      sourceListingUrl: memory.listingUrls[product.sku] ?? imported?.supplierUrl ?? null,
      images,
      imageAttribution: media?.attribution ?? (imported ? `Supplier listing photos for ${imported.sku}` : null),
      heroImage: images[0]?.md ?? imported?.image ?? null,
    };
  });
}

export function importerStatus() {
  return {
    credentials: getDhgateCredentialStatus(),
    s3Configured: Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY),
    robotsNote: "Automated HTML fetches honor robots.txt and stop on Cloudflare challenges. Official Open Platform API is preferred.",
  };
}

export async function previewImport(sourceUrl: string, sku?: string) {
  const preview = await previewDhgateImport(sourceUrl);
  if (preview.ok && preview.listing && sku) {
    await loadState();
    memory.importDrafts.unshift({
      id: `imp_${Date.now()}`,
      sku,
      sourceUrl,
      listing: preview.listing,
      status: "preview",
      createdAt: new Date().toISOString(),
    });
    await saveState();
  }
  return preview;
}

export async function publishImportedListing(input: {
  sku: string;
  sourceUrl: string;
  imageUrls?: string[];
  uploads?: Buffer[];
}) {
  const product = getDropshipProduct(input.sku);
  if (!product) throw new Error("Unknown dropship SKU");
  const preview = await previewDhgateImport(input.sourceUrl);
  if (preview.listing && preview.blocked) {
    throw new Error(preview.message);
  }
  const imageUrls = input.imageUrls?.length ? input.imageUrls : preview.listing?.imageUrls ?? [];
  const media = await rehostProductImages({
    sku: input.sku,
    sourceListingUrl: input.sourceUrl,
    attribution: `Supplier listing photos from ${input.sourceUrl}. Rehosted for this dropship SKU.`,
    imageUrls,
    uploads: input.uploads,
  });
  await loadState();
  memory.media[input.sku] = media;
  memory.listingUrls[input.sku] = input.sourceUrl;
  memory.importDrafts = memory.importDrafts.map((draft) =>
    draft.sku === input.sku && draft.sourceUrl === input.sourceUrl ? { ...draft, status: "published" } : draft,
  );
  await saveState();
  return media;
}

export async function uploadManualImages(input: { sku: string; sourceUrl?: string; uploads: Buffer[] }) {
  const product = getDropshipProduct(input.sku);
  if (!product) throw new Error("Unknown dropship SKU");
  const sourceUrl = input.sourceUrl?.trim() || product.supplierUrl;
  const media = await rehostProductImages({
    sku: input.sku,
    sourceListingUrl: sourceUrl,
    attribution: `Admin re-hosted photos for ${input.sku}, sourced from ${sourceUrl}.`,
    uploads: input.uploads,
  });
  await loadState();
  memory.media[input.sku] = media;
  memory.listingUrls[input.sku] = sourceUrl;
  await saveState();
  return media;
}

export async function refreshProductImages(sku?: string) {
  await loadState();
  const skus = sku ? [sku] : Object.keys(memory.listingUrls);
  const results = [];
  for (const itemSku of skus) {
    const sourceUrl = memory.listingUrls[itemSku];
    if (!sourceUrl || !/\/product\//.test(sourceUrl)) {
      results.push({ sku: itemSku, ok: false, message: "No exact DHgate product page URL stored yet." });
      continue;
    }
    try {
      const media = await publishImportedListing({ sku: itemSku, sourceUrl });
      results.push({ sku: itemSku, ok: true, images: media.images.length });
    } catch (error) {
      results.push({ sku: itemSku, ok: false, message: error instanceof Error ? error.message : "refresh failed" });
    }
  }
  return { results, credentials: getDhgateCredentialStatus() };
}

export async function listOriginalsCatalog() {
  await loadState();
  return SKYCOIN_ORIGINALS.filter((item) => !memory.unpublishedOriginals.includes(item.sku)).map((item) => ({
    ...item,
    published: true,
  }));
}

export async function setOriginalPublished(sku: string, published: boolean) {
  await loadState();
  memory.unpublishedOriginals = published
    ? memory.unpublishedOriginals.filter((item) => item !== sku)
    : [...new Set([...memory.unpublishedOriginals, sku])];
  await saveState();
  return { sku, published };
}

export async function generateOriginalDraft(topic: string) {
  let body = "";
  let source: "llm" | "seed" = "seed";
  try {
    const result = await invokeLLM({
      messages: [
        { role: "system", content: "Write a useful, specific digital product draft. No fluff, no investment advice, no copyrighted characters." },
        { role: "user", content: `Create a high-quality draft for: ${topic}` },
      ],
      maxTokens: 1200,
    });
    const content = result.choices[0]?.message.content;
    body = typeof content === "string" ? content : "";
    if (body.trim()) source = "llm";
  } catch {
    body = "";
  }
  if (!body.trim()) {
    body = `Draft outline for ${topic}\n\nThis fallback draft was saved because the shared LLM client was unavailable. An admin should replace it with a reviewed manuscript before publishing.`;
  }
  await loadState();
  const draft: OriginalDraft = {
    id: `draft_${Date.now()}`,
    title: topic,
    body,
    status: "pending_review",
    createdAt: new Date().toISOString(),
  };
  memory.originalDrafts.unshift(draft);
  await saveState();
  return { draft, source };
}

export async function reviewOriginalDraft(id: string, status: "approved" | "rejected") {
  await loadState();
  const draft = memory.originalDrafts.find((item) => item.id === id);
  if (!draft) throw new Error("Draft not found");
  draft.status = status;
  await saveState();
  return draft;
}

export async function listOriginalDrafts() {
  await loadState();
  return memory.originalDrafts;
}

export async function checkoutOriginal(input: {
  userId: number;
  sku: string;
  origin?: string;
}) {
  const product = getSkycoinOriginal(input.sku);
  if (!product) return { success: false as const, message: "Unknown Skycoin Original." };
  await loadState();
  if (memory.unpublishedOriginals.includes(product.sku)) {
    return { success: false as const, message: "This Original is waiting on admin review." };
  }
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Stripe test checkout stays fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
  }
  const stripe = stripeTestClient();
  if (!stripe) {
    return { success: false as const, message: "Stripe test checkout is unavailable because STRIPE_SECRET_KEY is unset." };
  }
  const origin = input.origin || "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    success_url: `${origin}/downloads?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/shop/originals/${product.sku}?checkout=cancel`,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: product.priceCents,
        product_data: { name: product.title, description: product.description.slice(0, 180) },
      },
    }],
    metadata: { userId: String(input.userId), sku: product.sku, kind: "originals" },
  });
  const { recordExternalShopOrder } = await import("./shop-checkout-store");
  await recordExternalShopOrder({
    userId: input.userId,
    buyerHandle: `user-${input.userId}`,
    buyerEmail: null,
    sku: product.sku,
    title: product.title,
    retailPriceCents: product.priceCents,
    supplierCostCents: 0,
    supplierUrl: `https://skycoin4444.com/shop/originals/${product.sku}`,
    paymentMethod: "stripe",
    paymentStatus: "pending_payment",
    stripeSessionId: session.id,
    digital: true,
  });
  return { success: true as const, url: session.url, sessionId: session.id, message: "Stripe TEST checkout session created. Order routed to /admin." };
}

export async function grantOriginalEntitlement(userId: number, sku: string, stripeSessionId?: string) {
  await loadState();
  if (!memory.entitlements.some((item) => item.userId === userId && item.sku === sku)) {
    memory.entitlements.push({ userId, sku, grantedAt: new Date().toISOString(), stripeSessionId });
    await saveState();
  }
  try {
    await persistOriginalFilesToStorage(sku);
  } catch {
    // Local generation still works if object storage is unset.
  }
}

export async function fulfillOriginalsSession(session: { id?: string; metadata?: Record<string, string>; payment_status?: string }) {
  if (session.metadata?.kind !== "originals") return { handled: false as const };
  const userId = Number(session.metadata.userId);
  const sku = session.metadata.sku;
  if (!userId || !sku) return { handled: false as const };
  if (session.payment_status && session.payment_status !== "paid") return { handled: true as const, granted: false };
  await grantOriginalEntitlement(userId, sku, session.id);
  try {
    const { markShopOrderPaidFromStripeSession } = await import("./shop-checkout-store");
    await markShopOrderPaidFromStripeSession(session.id);
  } catch {
    // Admin queue still receives the pending order created at checkout.
  }
  return { handled: true as const, granted: true };
}

export async function confirmOriginalCheckout(userId: number, sessionId: string) {
  const stripe = stripeTestClient();
  if (!stripe) return { success: false as const, message: "Stripe is not configured." };
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.metadata?.kind !== "originals" || Number(session.metadata.userId) !== userId) {
    return { success: false as const, message: "Checkout session does not match this account." };
  }
  if (session.payment_status !== "paid") {
    return { success: false as const, message: "Payment is not complete yet." };
  }
  await grantOriginalEntitlement(userId, session.metadata.sku, session.id);
  return { success: true as const, sku: session.metadata.sku };
}

export async function listMyDownloads(userId: number) {
  await loadState();
  const owned = memory.entitlements.filter((item) => item.userId === userId);
  const exp = Math.floor(Date.now() / 1000) + DOWNLOAD_LINK_TTL_SECONDS;
  return owned.map((item) => {
    const product = getSkycoinOriginal(item.sku);
    return {
      sku: item.sku,
      title: product?.title ?? item.sku,
      grantedAt: item.grantedAt,
      files: (product?.files ?? []).map((file) => ({
        ...file,
        href: `/api/downloads?${buildDownloadQuery({ sku: item.sku, userId, file: file.name, exp })}`,
        expiresAt: new Date(exp * 1000).toISOString(),
      })),
    };
  });
}

export async function userOwnsOriginal(userId: number, sku: string) {
  await loadState();
  return memory.entitlements.some((item) => item.userId === userId && item.sku === sku);
}

export function listBundles() {
  return listQuotedBundles();
}

export function quoteShopBundle(id: string) {
  const bundle = getShopBundle(id);
  if (!bundle || !isBundleCatalogComplete(bundle)) return null;
  return { ...bundle, quote: quoteBundle(bundle) };
}

export async function checkoutBundle(input: {
  userId: number;
  bundleId: string;
  origin?: string;
}) {
  const quoted = quoteShopBundle(input.bundleId);
  if (!quoted) return { success: false as const, message: "Unknown bundle." };
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Bundle checkout stays fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
  }
  const stripe = stripeTestClient();
  if (!stripe) return { success: false as const, message: "Stripe test checkout is unavailable because STRIPE_SECRET_KEY is unset." };
  const origin = input.origin || "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    success_url: `${origin}/shop?bundle=success`,
    cancel_url: `${origin}/shop?bundle=cancel`,
    shipping_address_collection: { allowed_countries: ["US"] },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: quoted.quote.bundlePriceCents,
          product_data: { name: quoted.title, description: quoted.description.slice(0, 180) },
        },
      },
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: quoted.shippingEstimateCents,
          product_data: { name: `${quoted.title} shipping estimate` },
        },
      },
    ],
    metadata: { userId: String(input.userId), bundleId: quoted.id, kind: "bundle" },
  });
  const { recordExternalShopOrder } = await import("./shop-checkout-store");
  await recordExternalShopOrder({
    userId: input.userId,
    buyerHandle: `user-${input.userId}`,
    buyerEmail: null,
    sku: quoted.id,
    title: quoted.title,
    retailPriceCents: quoted.quote.bundlePriceCents,
    supplierCostCents: quoted.quote.supplierCostCents,
    supplierUrl: "https://skycoin4444.com/admin",
    paymentMethod: "stripe",
    paymentStatus: "pending_payment",
    stripeSessionId: session.id,
    digital: false,
    shippingCents: quoted.shippingEstimateCents,
  });
  return {
    success: true as const,
    url: session.url,
    quote: quoted.quote,
    message: "Stripe TEST checkout created. Paid bundles route to /admin fulfillment.",
  };
}

export function retailMarkupUnchanged(supplierCostCents: number) {
  return retailPriceCents(supplierCostCents);
}
