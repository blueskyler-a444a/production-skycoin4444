import { desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import {
  CRYPTO_PAYMENT_TOKENS,
  DROPSHIP_CATALOG,
  DROPSHIP_CATEGORIES,
  DROPSHIP_FULFILLMENT_STATUSES,
  DROPSHIP_RECEIVING_WALLET,
  categoryCoverage,
  getDropshipProduct,
  isDhgateSupplierUrl,
  listDropshipCatalog,
  quoteCryptoAmount,
  retailPriceCents,
  sky444tDropshipPrice,
  type CryptoPaymentToken,
  type DropshipFulfillmentStatus,
  type DropshipPaymentMethod,
  type DropshipProduct,
} from "@shared/dropship-catalog";
import {
  AI_CREDIT_PACKS,
  TOKEN_STORE_BUNDLES,
  TOKEN_STORE_DISCLOSURE,
  TOKEN_STORE_META,
  UTILITY_SPEND_TABLE,
  getAiCreditPack,
  getTokenStoreBundle,
  quoteCustomTokenStorePurchase,
} from "@shared/token-store";
import {
  DEFAULT_AI_MARGIN_MULTIPLIER,
  STARTER_AI_CREDIT_MICRO_USD,
  meterHopeAiTurn,
  microUsdToUsd,
  unitEconomicsFromEvents,
} from "@shared/hope-ai-metering";
import { buildUnifiedProfitBreakdown } from "@shared/unified-economy";
import {
  SKY444T_SUPPLY_SPLIT,
  SKY444T_TOKEN,
  SKY444T_UTILITY_CREDIT_CENTS,
  isFinancialSandboxEnabled,
  usdCentsForSky444t,
} from "@shared/sky444t-treasury";
import { memePaymentOptions } from "./meme-coin-store";
import { memeReceiveAddress } from "./wallets";
import {
  creditSandboxAmount,
  debitSky444t,
  getTreasurySnapshot,
  getUserSky444tBalance,
} from "./ecosystem-pillars-store";
import {
  dropshipOrders,
  dropshipProducts,
  hopeAiCreditBalances,
  hopeAiMeteringConfig,
  hopeAiUsageEvents,
  tokenStorePurchases,
  utilitySinkSpends,
} from "../drizzle/schema-extended";
import { platformRuntimeSettings } from "../drizzle/schema";

export const BOARD_SOCIAL_SINKS = [
  { id: "board-thread-boost", label: "Board thread boost", costSky444t: 3, summary: "Highlight a /boards thread for one cycle." },
  { id: "social-profile-badge", label: "Social profile badge", costSky444t: 2, summary: "Unlock a cosmetic social/profile badge." },
] as const;

type ShippingInput = {
  name: string;
  line1: string;
  city: string;
  region: string;
  postal: string;
  country: string;
};

type DropshipOrder = {
  id: number;
  userId: number;
  buyerHandle: string;
  buyerEmail?: string | null;
  shipping: ShippingInput;
  items: Array<{ sku: string; title: string; quantity: number; retailPriceCents: number; supplierCostCents: number; supplierUrl: string }>;
  paymentMethod: DropshipPaymentMethod;
  paymentStatus: string;
  fulfillmentStatus: DropshipFulfillmentStatus;
  trackingNumber: string | null;
  retailTotalCents: number;
  supplierCostCents: number;
  profitMarginCents: number;
  sky444tAmount: number;
  cryptoToken: string | null;
  cryptoAmount: string | null;
  cryptoTxHash: string | null;
  stripeSessionId: string | null;
  receivingWallet: string | null;
  createdAt: Date;
};

type TokenPurchase = {
  id: number;
  userId: number;
  bundleId: string;
  sky444tAmount: number;
  priceCents: number;
  paymentMethod: "stripe" | "crypto";
  paymentStatus: string;
  cryptoToken: string | null;
  cryptoAmount: string | null;
  cryptoTxHash: string | null;
  stripeSessionId: string | null;
  credited: boolean;
  createdAt: Date;
};

type AiBalance = { userId: number; balanceMicroUsd: number; starterGranted: boolean };
type AiEvent = {
  userId: number | null;
  inputTokens: number;
  outputTokens: number;
  usageSource: string;
  providerCostUsd: number;
  billedMicroUsd: number;
  marginMultiplier: number;
  createdAt: Date;
};
type SinkSpend = { userId: number; sinkId: string; targetRef?: string; amountSky444t: number; utilityCents: number; createdAt: Date };

const memory = {
  products: DROPSHIP_CATALOG.map((item) => ({ ...item })),
  orders: [] as DropshipOrder[],
  nextOrderId: 1,
  purchases: [] as TokenPurchase[],
  nextPurchaseId: 1,
  aiBalances: new Map<number, AiBalance>(),
  aiEvents: [] as AiEvent[],
  marginMultiplier: DEFAULT_AI_MARGIN_MULTIPLIER,
  sinks: [] as SinkSpend[],
  tracking: new Map<number, string>(),
  productOverrides: new Map<string, { hidden?: boolean; retailPriceCents?: number }>(),
};

const TRACKING_SETTING_KEY = "dropshipTracking";
const PRODUCT_OVERRIDE_SETTING_KEY = "dropshipProductOverrides";

async function readJsonSetting<T>(key: string, fallback: T): Promise<T> {
  return withDb(async (db) => {
    const rows = await db.select().from(platformRuntimeSettings).where(eq(platformRuntimeSettings.settingKey, key)).limit(1);
    if (!rows[0]?.settingValue) return fallback;
    try {
      return JSON.parse(rows[0].settingValue) as T;
    } catch {
      return fallback;
    }
  }, fallback);
}

async function writeJsonSetting(key: string, value: unknown) {
  const settingValue = JSON.stringify(value);
  await withDb(async (db) => {
    await db.insert(platformRuntimeSettings).values({ settingKey: key, settingValue }).onDuplicateKeyUpdate({
      set: { settingValue },
    });
    return true;
  }, false);
}

async function loadDropshipAdminMeta() {
  const tracking = await readJsonSetting<Record<string, string>>(TRACKING_SETTING_KEY, {});
  const overrides = await readJsonSetting<Record<string, { hidden?: boolean; retailPriceCents?: number }>>(PRODUCT_OVERRIDE_SETTING_KEY, {});
  for (const [id, value] of Object.entries(tracking)) {
    if (value) memory.tracking.set(Number(id), value);
  }
  for (const [sku, value] of Object.entries(overrides)) {
    memory.productOverrides.set(sku, value);
  }
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-05-27.dahlia" as any });
}

export async function seedDropshipCatalog() {
  memory.products = DROPSHIP_CATALOG.map((item) => ({ ...item }));
  await withDb(async (db) => {
    for (const item of DROPSHIP_CATALOG) {
      await db.insert(dropshipProducts).values({
        sku: item.sku,
        title: item.title,
        description: item.description,
        category: item.category,
        supplierCostCents: item.supplierCostCents,
        retailPriceCents: item.retailPriceCents,
        supplierUrl: item.supplierUrl,
        supplierNotes: item.supplierNotes,
        glyph: item.glyph,
        accent: item.accent,
        stock: item.stock,
        unbranded: true,
      }).onDuplicateKeyUpdate({
        set: {
          title: item.title,
          description: item.description,
          retailPriceCents: item.listedRetailPriceCents ?? retailPriceCents(item.supplierCostCents),
          supplierCostCents: item.supplierCostCents,
        },
      });
    }
    return true;
  }, false);
  return { seeded: DROPSHIP_CATALOG.length };
}

export async function listDropshipProducts(filter?: { query?: string; category?: string; includeHidden?: boolean }) {
  await seedDropshipCatalog();
  await loadDropshipAdminMeta();
  const dbRows = await withDb(async (db) => db.select().from(dropshipProducts), [] as Array<typeof dropshipProducts.$inferSelect>);
  const source: DropshipProduct[] = dbRows.length > 0
    ? dbRows.map((row) => ({
        sku: row.sku,
        title: row.title,
        description: row.description,
        category: row.category as DropshipProduct["category"],
        supplierCostCents: row.supplierCostCents,
        retailPriceCents: row.retailPriceCents,
        supplierUrl: getDropshipProduct(row.sku)?.supplierUrl ?? row.supplierUrl,
        supplierNotes: row.supplierNotes,
        glyph: row.glyph,
        accent: row.accent,
        stock: row.stock,
        unbranded: true as const,
        listedRetailPriceCents: getDropshipProduct(row.sku)?.listedRetailPriceCents,
        priceFrom: getDropshipProduct(row.sku)?.priceFrom,
        rating: getDropshipProduct(row.sku)?.rating,
        reviews: getDropshipProduct(row.sku)?.reviews,
        sold: getDropshipProduct(row.sku)?.sold,
        freeShipping: getDropshipProduct(row.sku)?.freeShipping,
        supplierStore: getDropshipProduct(row.sku)?.supplierStore,
        supplierUnit: getDropshipProduct(row.sku)?.supplierUnit,
        image: getDropshipProduct(row.sku)?.image,
        gallery: getDropshipProduct(row.sku)?.gallery,
      }))
    : memory.products;
  const query = filter?.query?.trim().toLowerCase() ?? "";
  const category = filter?.category && filter.category !== "all" ? filter.category : null;
  return source.filter((item) => {
    if (item.sku === "DS-BAG-BROWN") return false;
    const override = memory.productOverrides.get(item.sku);
    if (!filter?.includeHidden && override?.hidden) return false;
    if (category && item.category !== category) return false;
    if (!query) return true;
    return [item.sku, item.title, item.description, item.category].some((value) => value.toLowerCase().includes(query));
  }).map((item) => {
    const override = memory.productOverrides.get(item.sku);
    const retail = override?.retailPriceCents && override.retailPriceCents > 0
      ? override.retailPriceCents
      : item.listedRetailPriceCents ?? retailPriceCents(item.supplierCostCents);
    return {
      ...item,
      hidden: Boolean(override?.hidden),
      retailPriceCents: retail,
      sky444tPrice: sky444tDropshipPrice(retail),
    };
  });
}

export async function listAdminDropshipProducts() {
  return listDropshipProducts({ includeHidden: true });
}

export async function updateDropshipProductAdmin(input: {
  sku: string;
  hidden?: boolean;
  retailPriceCents?: number;
}) {
  await loadDropshipAdminMeta();
  const current = memory.productOverrides.get(input.sku) ?? {};
  const next = {
    ...current,
    ...(input.hidden !== undefined ? { hidden: input.hidden } : {}),
    ...(input.retailPriceCents !== undefined ? { retailPriceCents: input.retailPriceCents } : {}),
  };
  memory.productOverrides.set(input.sku, next);
  const serialized: Record<string, { hidden?: boolean; retailPriceCents?: number }> = {};
  for (const [sku, value] of memory.productOverrides.entries()) serialized[sku] = value;
  await writeJsonSetting(PRODUCT_OVERRIDE_SETTING_KEY, serialized);
  if (input.retailPriceCents && input.retailPriceCents > 0) {
    await withDb(async (db) => {
      await db.update(dropshipProducts).set({ retailPriceCents: input.retailPriceCents! }).where(eq(dropshipProducts.sku, input.sku));
      return true;
    }, false);
    const product = memory.products.find((item) => item.sku === input.sku);
    if (product) product.retailPriceCents = input.retailPriceCents;
  }
  return { success: true as const, sku: input.sku, ...next };
}

export async function getDropshipCatalogMeta() {
  return {
    categories: DROPSHIP_CATEGORIES,
    coverage: categoryCoverage(),
    markupPercent: 44,
    receivingWallet: DROPSHIP_RECEIVING_WALLET,
    tokens: CRYPTO_PAYMENT_TOKENS,
    memePayments: memePaymentOptions(),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    stripeReady: Boolean(process.env.STRIPE_SECRET_KEY),
    products: await listDropshipProducts(),
  };
}

function hydrateOrder(row: typeof dropshipOrders.$inferSelect): DropshipOrder {
  return {
    id: row.id,
    userId: row.userId ?? 0,
    buyerHandle: row.buyerHandle,
    buyerEmail: row.buyerEmail ?? null,
    shipping: {
      name: row.shippingName,
      line1: row.shippingLine1,
      city: row.shippingCity,
      region: row.shippingRegion,
      postal: row.shippingPostal,
      country: row.shippingCountry,
    },
    items: Array.isArray(row.itemsJson) ? row.itemsJson as DropshipOrder["items"] : [],
    paymentMethod: row.paymentMethod as DropshipPaymentMethod,
    paymentStatus: row.paymentStatus,
    fulfillmentStatus: row.fulfillmentStatus as DropshipFulfillmentStatus,
    trackingNumber: memory.tracking.get(row.id) ?? null,
    retailTotalCents: row.retailTotalCents,
    supplierCostCents: row.supplierCostCents,
    profitMarginCents: row.profitMarginCents,
    sky444tAmount: row.sky444tAmount,
    cryptoToken: row.cryptoToken,
    cryptoAmount: row.cryptoAmount,
    cryptoTxHash: row.cryptoTxHash,
    stripeSessionId: row.stripeSessionId,
    receivingWallet: row.receivingWallet,
    createdAt: row.createdAt,
  };
}

async function persistOrder(order: DropshipOrder) {
  memory.orders.push(order);
  const dbId = await withDb(async (db) => {
    const result = await db.insert(dropshipOrders).values({
      userId: order.userId,
      buyerHandle: order.buyerHandle,
      shippingName: order.shipping.name,
      shippingLine1: order.shipping.line1,
      shippingCity: order.shipping.city,
      shippingRegion: order.shipping.region,
      shippingPostal: order.shipping.postal,
      shippingCountry: order.shipping.country,
      itemsJson: order.items,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
      retailTotalCents: order.retailTotalCents,
      supplierCostCents: order.supplierCostCents,
      profitMarginCents: order.profitMarginCents,
      sky444tAmount: order.sky444tAmount,
      cryptoToken: order.cryptoToken,
      cryptoAmount: order.cryptoAmount,
      cryptoTxHash: order.cryptoTxHash,
      stripeSessionId: order.stripeSessionId,
      receivingWallet: order.receivingWallet,
    });
    return Number((result as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId ?? (result as { insertId?: number }).insertId ?? 0);
  }, 0);
  if (dbId > 0) order.id = dbId;
}

export async function checkoutDropshipOrder(input: {
  userId: number;
  buyerHandle: string;
  sku: string;
  quantity: number;
  paymentMethod: DropshipPaymentMethod;
  shipping: ShippingInput;
  cryptoToken?: CryptoPaymentToken;
  cryptoTxHash?: string;
  origin?: string;
}) {
  const product = (await listDropshipProducts({ includeHidden: true })).find((item) => item.sku === input.sku) ?? getDropshipProduct(input.sku);
  if (!product) return { success: false as const, message: "Unknown dropship SKU." };
  if ("hidden" in product && product.hidden) return { success: false as const, message: "This Super Shop item is hidden." };
  if (!Number.isSafeInteger(product.stock) || product.stock <= 0) {
    return { success: false as const, message: "Supplier stock is unverified. This listing is quote-only until an admin confirms current availability." };
  }
  const quantity = Math.max(1, Math.min(10, Math.floor(input.quantity)));
  const retailTotalCents = product.retailPriceCents * quantity;
  const supplierCostCents = product.supplierCostCents * quantity;
  const sky444tAmount = sky444tDropshipPrice(product.retailPriceCents) * quantity;
  const order: DropshipOrder = {
    id: memory.nextOrderId++,
    userId: input.userId,
    buyerHandle: input.buyerHandle,
    shipping: input.shipping,
    items: [{
      sku: product.sku,
      title: product.title,
      quantity,
      retailPriceCents: product.retailPriceCents,
      supplierCostCents: product.supplierCostCents,
      supplierUrl: product.supplierUrl,
    }],
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending_payment",
    fulfillmentStatus: "pending",
    trackingNumber: null,
    retailTotalCents,
    supplierCostCents,
    profitMarginCents: retailTotalCents - supplierCostCents,
    sky444tAmount,
    cryptoToken: null,
    cryptoAmount: null,
    cryptoTxHash: null,
    stripeSessionId: null,
    receivingWallet: DROPSHIP_RECEIVING_WALLET,
    createdAt: new Date(),
  };

  if (input.paymentMethod === "sky444t") {
    if (!isFinancialSandboxEnabled()) {
      return { success: false as const, message: "SKY444T checkout is fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
    }
    const debit = await debitSky444t(input.userId, sky444tAmount, "dropshipCheckout", product.sku);
    if (!debit.success) return debit;
    order.paymentStatus = "paid";
  } else if (input.paymentMethod === "crypto") {
    const token = input.cryptoToken ?? "USDC";
    if (!CRYPTO_PAYMENT_TOKENS.includes(token)) return { success: false as const, message: "Unsupported crypto token." };
    if (token === "DOGE" || token === "TRUMP") {
      const coin = token === "DOGE" ? "doge" : "trump";
      const receiveAddress = memeReceiveAddress(coin);
      if (!receiveAddress) {
        return { success: false as const, message: `${token} checkout is hidden until ${token === "DOGE" ? "DOGE_RECEIVE_ADDRESS" : "TRUMP_SOL_RECEIVE_ADDRESS"} is set.` };
      }
      order.cryptoToken = token;
      order.receivingWallet = receiveAddress;
      order.paymentStatus = "pending_payment";
      await persistOrder(order);
      const { createMemePayment } = await import("./meme-coin-store");
      const payment = await createMemePayment({
        userId: input.userId,
        coin,
        usdCents: retailTotalCents,
        purpose: "dropship",
        purposeRef: String(order.id),
      });
      if (!payment.success) return payment;
      order.cryptoAmount = payment.payment.quotedAmount;
      return {
        success: true as const,
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        retailTotalCents,
        memePayment: payment.payment,
        message: `${token} quote locked for 15 minutes. Send the exact amount to the receive address.`,
      };
    }
    if (!input.cryptoTxHash || !/^0x[a-fA-F0-9]{64}$/.test(input.cryptoTxHash)) {
      return { success: false as const, message: "Submit a 0x transaction hash for admin verification." };
    }
    order.cryptoToken = token;
    order.cryptoAmount = quoteCryptoAmount(retailTotalCents, token);
    order.cryptoTxHash = input.cryptoTxHash;
    order.paymentStatus = "awaiting_tx_verification";
  } else {
    const stripe = stripeClient();
    if (!stripe) {
      await persistOrder(order);
      return {
        success: false as const,
        message: "Stripe is not configured (STRIPE_SECRET_KEY missing). Order queued as pending payment.",
        orderId: order.id,
      };
    }
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${input.origin || "http://localhost:3000"}/marketplace?dropship=success`,
      cancel_url: `${input.origin || "http://localhost:3000"}/marketplace?dropship=cancel`,
      line_items: [{
        quantity,
        price_data: {
          currency: "usd",
          unit_amount: product.retailPriceCents,
          product_data: { name: product.title },
        },
      }],
      metadata: { userId: String(input.userId), sku: product.sku, kind: "dropship" },
    });
    order.stripeSessionId = session.id;
    await persistOrder(order);
    return {
      success: true as const,
      orderId: order.id,
      checkoutMode: "stripe" as const,
      url: session.url,
      message: "Stripe checkout session created. Admin fulfillment starts after payment confirmation.",
    };
  }

  await persistOrder(order);
  return {
    success: true as const,
    orderId: order.id,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    retailTotalCents,
    supplierCostCents,
    profitMarginCents: order.profitMarginCents,
    sky444tAmount,
    message: input.paymentMethod === "crypto"
      ? "Crypto payment queued for admin transaction verification before fulfillment."
      : "SKY444T utility credits deducted. Order routed to the admin fulfillment queue.",
  };
}

export async function listAdminDropshipOrders() {
  await loadDropshipAdminMeta();
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(dropshipOrders).orderBy(desc(dropshipOrders.createdAt)).limit(200);
    return rows.map(hydrateOrder);
  }, [] as DropshipOrder[]);
  let orders = dbRows.length > 0 ? dbRows : [...memory.orders].reverse();
  if (dbRows.length === 0) {
    try {
      const { listShopOrdersForAdmin } = await import("./shop-checkout-store");
      const shopOrders = listShopOrdersForAdmin().map((order) => ({
        ...order,
        userId: order.userId ?? 0,
        receivingWallet: null,
        trackingNumber: order.trackingNumber,
      }));
      const seen = new Set(orders.map((order) => order.id));
      orders = [...orders, ...shopOrders.filter((order) => !seen.has(order.id))];
    } catch {
      // Shop checkout memory is optional when that module is unavailable.
    }
  }
  return {
    orders: orders.map((order) => ({
      ...order,
      trackingNumber: order.trackingNumber ?? memory.tracking.get(order.id) ?? null,
      supplierLinks: order.items.map((item) => item.supplierUrl),
    })),
    summary: {
      totalOrders: orders.length,
      pending: orders.filter((order) => order.fulfillmentStatus === "pending").length,
      awaitingVerification: orders.filter((order) => order.paymentStatus === "awaiting_tx_verification").length,
    },
  };
}

export async function updateDropshipFulfillment(orderId: number, status: DropshipFulfillmentStatus, trackingNumber?: string) {
  const normalizedStatus = status === "ordered" ? "ordered_from_supplier" : status;
  if (!DROPSHIP_FULFILLMENT_STATUSES.includes(status) && !DROPSHIP_FULFILLMENT_STATUSES.includes(normalizedStatus)) {
    return { success: false as const, message: "Unknown fulfillment status." };
  }
  const memoryOrder = memory.orders.find((order) => order.id === orderId);
  if (memoryOrder) {
    memoryOrder.fulfillmentStatus = normalizedStatus;
    if (trackingNumber !== undefined) memoryOrder.trackingNumber = trackingNumber.trim() || null;
  }
  if (trackingNumber !== undefined) {
    const cleaned = trackingNumber.trim().slice(0, 80);
    if (cleaned) memory.tracking.set(orderId, cleaned);
    else memory.tracking.delete(orderId);
    const serialized: Record<string, string> = {};
    for (const [id, value] of memory.tracking.entries()) serialized[String(id)] = value;
    await writeJsonSetting(TRACKING_SETTING_KEY, serialized);
  }
  await withDb(async (db) => {
    await db.update(dropshipOrders).set({ fulfillmentStatus: normalizedStatus }).where(eq(dropshipOrders.id, orderId));
    return true;
  }, false);
  if (!memoryOrder) {
    const listed = await listAdminDropshipOrders();
    if (!listed.orders.some((order) => order.id === orderId)) {
      return { success: false as const, message: "Order not found." };
    }
  }
  try {
    const { notifyShopFulfillmentChange } = await import("./shop-checkout-store");
    await notifyShopFulfillmentChange(orderId, normalizedStatus, trackingNumber ?? memory.tracking.get(orderId) ?? null);
  } catch {
    // Status email stays best-effort so fulfillment updates still succeed.
  }
  return { success: true as const, orderId, fulfillmentStatus: normalizedStatus, trackingNumber: memory.tracking.get(orderId) ?? null };
}

export async function verifyDropshipCryptoPayment(orderId: number, approved: boolean) {
  const memoryOrder = memory.orders.find((order) => order.id === orderId);
  const nextStatus = approved ? "paid" : "rejected";
  if (memoryOrder) memoryOrder.paymentStatus = nextStatus;
  await withDb(async (db) => {
    await db.update(dropshipOrders).set({ paymentStatus: nextStatus }).where(eq(dropshipOrders.id, orderId));
    return true;
  }, false);
  return { success: true as const, orderId, paymentStatus: nextStatus };
}

export async function updateDropshipSupplierUrl(sku: string, supplierUrl: string, supplierNotes?: string) {
  if (!isDhgateSupplierUrl(supplierUrl)) {
    return { success: false as const, message: "Supplier URL must be an https://www.dhgate.com listing or search link." };
  }
  const product = memory.products.find((item) => item.sku === sku);
  if (product) {
    product.supplierUrl = supplierUrl;
    if (supplierNotes) product.supplierNotes = supplierNotes;
  }
  await withDb(async (db) => {
    await db.update(dropshipProducts).set({
      supplierUrl,
      ...(supplierNotes ? { supplierNotes } : {}),
    }).where(eq(dropshipProducts.sku, sku));
    return true;
  }, false);
  return { success: true as const, sku, supplierUrl };
}

export async function getTokenStorefront(userId?: number | null) {
  const treasury = await getTreasurySnapshot(userId ?? null);
  return {
    ...TOKEN_STORE_META,
    disclosure: TOKEN_STORE_DISCLOSURE,
    bundles: TOKEN_STORE_BUNDLES,
    customPricing: { unitUsd: 0.44, examples: [25, 100, 500, 1000].map((quantity) => quoteCustomTokenStorePurchase(quantity)) },
    aiPacks: AI_CREDIT_PACKS,
    utilityTable: UTILITY_SPEND_TABLE,
    treasury,
    split: SKY444T_SUPPLY_SPLIT,
    stripeReady: Boolean(process.env.STRIPE_SECRET_KEY),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
  };
}

async function persistPurchase(purchase: TokenPurchase) {
  memory.purchases.push(purchase);
  await withDb(async (db) => {
    await db.insert(tokenStorePurchases).values({
      userId: purchase.userId,
      bundleId: purchase.bundleId,
      sky444tAmount: purchase.sky444tAmount,
      priceCents: purchase.priceCents,
      paymentMethod: purchase.paymentMethod,
      paymentStatus: purchase.paymentStatus,
      cryptoToken: purchase.cryptoToken,
      cryptoAmount: purchase.cryptoAmount,
      cryptoTxHash: purchase.cryptoTxHash,
      stripeSessionId: purchase.stripeSessionId,
      credited: purchase.credited,
    });
    return true;
  }, false);
}

export async function purchaseTokenStoreCredits(input: {
  userId: number;
  bundleId?: string;
  quantity?: number;
  paymentMethod: "stripe" | "crypto";
  cryptoToken?: CryptoPaymentToken;
  cryptoTxHash?: string;
  origin?: string;
}) {
  const bundle = input.bundleId ? getTokenStoreBundle(input.bundleId) : null;
  const quantity = bundle?.sky444t ?? input.quantity ?? 0;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50_000) {
    return { success: false as const, message: "Choose a bundle or a custom quantity between 1 and 50,000 SKY444T." };
  }
  const priceCents = usdCentsForSky444t(quantity);
  const purchase: TokenPurchase = {
    id: memory.nextPurchaseId++,
    userId: input.userId,
    bundleId: bundle?.id ?? "custom",
    sky444tAmount: quantity,
    priceCents,
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending_payment",
    cryptoToken: null,
    cryptoAmount: null,
    cryptoTxHash: null,
    stripeSessionId: null,
    credited: false,
    createdAt: new Date(),
  };

  if (input.paymentMethod === "crypto") {
    const token = input.cryptoToken ?? "USDC";
    if (!input.cryptoTxHash || !/^0x[a-fA-F0-9]{64}$/.test(input.cryptoTxHash)) {
      return { success: false as const, message: "Submit a 0x transaction hash for admin verification." };
    }
    purchase.cryptoToken = token;
    purchase.cryptoAmount = quoteCryptoAmount(priceCents, token);
    purchase.cryptoTxHash = input.cryptoTxHash;
    purchase.paymentStatus = "awaiting_tx_verification";
    await persistPurchase(purchase);
    return { success: true as const, purchaseId: purchase.id, paymentStatus: purchase.paymentStatus, priceCents, quantity, message: "Token-store crypto payment queued for admin approval." };
  }

  const stripe = stripeClient();
  if (!stripe) {
    await persistPurchase(purchase);
    return { success: false as const, message: "Stripe is not configured (STRIPE_SECRET_KEY missing).", purchaseId: purchase.id };
  }
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    success_url: `${input.origin || "http://localhost:3000"}/token-store?checkout=success`,
    cancel_url: `${input.origin || "http://localhost:3000"}/token-store?checkout=cancel`,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: priceCents,
        product_data: { name: `${quantity} SKY444T utility credits` },
      },
    }],
    metadata: { userId: String(input.userId), quantity: String(quantity), kind: "token-store" },
  });
  purchase.stripeSessionId = session.id;
  await persistPurchase(purchase);
  return { success: true as const, purchaseId: purchase.id, url: session.url, priceCents, quantity, message: "Stripe checkout session created for SKY444T utility credits." };
}

export async function listAdminTokenStorePurchases() {
  const dbRows = await withDb(async (db) => db.select().from(tokenStorePurchases).orderBy(desc(tokenStorePurchases.createdAt)).limit(200), []);
  return dbRows.length > 0 ? dbRows : [...memory.purchases].reverse();
}

export async function approveTokenStorePurchase(purchaseId: number, approved: boolean) {
  const purchase = memory.purchases.find((row) => row.id === purchaseId);
  if (!purchase) return { success: false as const, message: "Purchase not found." };
  if (!approved) {
    purchase.paymentStatus = "rejected";
    return { success: true as const, purchaseId, paymentStatus: "rejected" };
  }
  if (!purchase.credited) {
    const credited = await creditSandboxAmount(purchase.userId, purchase.sky444tAmount, "tokenStoreTopUp", String(purchase.id));
    if (!credited.success) return credited;
    purchase.credited = true;
  }
  purchase.paymentStatus = "paid";
  await withDb(async (db) => {
    await db.update(tokenStorePurchases).set({ paymentStatus: "paid", credited: true }).where(eq(tokenStorePurchases.id, purchaseId));
    return true;
  }, false);
  return { success: true as const, purchaseId, paymentStatus: "paid", credited: purchase.sky444tAmount };
}

async function getAiBalance(userId: number): Promise<AiBalance> {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(hopeAiCreditBalances).where(eq(hopeAiCreditBalances.userId, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (dbRow) return { userId, balanceMicroUsd: dbRow.balanceMicroUsd, starterGranted: dbRow.starterGranted };
  return memory.aiBalances.get(userId) ?? { userId, balanceMicroUsd: 0, starterGranted: false };
}

async function saveAiBalance(balance: AiBalance) {
  memory.aiBalances.set(balance.userId, balance);
  await withDb(async (db) => {
    await db.insert(hopeAiCreditBalances).values(balance).onDuplicateKeyUpdate({
      set: { balanceMicroUsd: balance.balanceMicroUsd, starterGranted: balance.starterGranted },
    });
    return true;
  }, false);
}

export async function ensureStarterAiCredits(userId: number) {
  const balance = await getAiBalance(userId);
  if (balance.starterGranted) return balance;
  const next = { userId, balanceMicroUsd: balance.balanceMicroUsd + STARTER_AI_CREDIT_MICRO_USD, starterGranted: true };
  await saveAiBalance(next);
  return next;
}

export async function getAiMarginMultiplier() {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(hopeAiMeteringConfig).where(eq(hopeAiMeteringConfig.configKey, "default")).limit(1);
    return rows[0] ?? null;
  }, null);
  if (dbRow) return Number(dbRow.marginMultiplier);
  return memory.marginMultiplier;
}

export async function setAiMarginMultiplier(multiplier: number) {
  if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 3) {
    return { success: false as const, message: "Margin multiplier must be between 1.00 and 3.00." };
  }
  memory.marginMultiplier = multiplier;
  await withDb(async (db) => {
    await db.insert(hopeAiMeteringConfig).values({ configKey: "default", marginMultiplier: multiplier.toFixed(3) }).onDuplicateKeyUpdate({
      set: { marginMultiplier: multiplier.toFixed(3) },
    });
    return true;
  }, false);
  return { success: true as const, marginMultiplier: multiplier };
}

export async function getHopeAiCreditSnapshot(userId: number) {
  const balance = await ensureStarterAiCredits(userId);
  return {
    balanceMicroUsd: balance.balanceMicroUsd,
    balanceUsd: microUsdToUsd(balance.balanceMicroUsd),
    starterGranted: balance.starterGranted,
    marginMultiplier: await getAiMarginMultiplier(),
    sky444tBalance: await getUserSky444tBalance(userId),
    utilityCreditUsd: SKY444T_TOKEN.utilityCreditUsd,
  };
}

export async function settleHopeAiMetering(input: {
  userId: number | null;
  promptText: string;
  completionText: string;
  providerUsage?: { prompt_tokens?: number; completion_tokens?: number } | null;
}) {
  const marginMultiplier = await getAiMarginMultiplier();
  const meter = meterHopeAiTurn({ ...input, marginMultiplier });
  const event: AiEvent = {
    userId: input.userId,
    inputTokens: meter.usage.inputTokens,
    outputTokens: meter.usage.outputTokens,
    usageSource: meter.usage.source,
    providerCostUsd: meter.providerCostUsd,
    billedMicroUsd: meter.billedMicroUsd,
    marginMultiplier,
    createdAt: new Date(),
  };

  if (input.userId) {
    const balance = await ensureStarterAiCredits(input.userId);
    if (balance.balanceMicroUsd >= meter.billedMicroUsd) {
      await saveAiBalance({ ...balance, balanceMicroUsd: balance.balanceMicroUsd - meter.billedMicroUsd });
    } else {
      const shortfallUsd = microUsdToUsd(meter.billedMicroUsd - balance.balanceMicroUsd);
      const skyNeeded = Math.max(1, Math.ceil(shortfallUsd / SKY444T_TOKEN.utilityCreditUsd));
      if (!isFinancialSandboxEnabled()) {
        return { success: false as const, message: "HOPE AI credits are exhausted. Top up from /token-store.", meter };
      }
      const debit = await debitSky444t(input.userId, skyNeeded, "hopeAiMetering", "prompt");
      if (!debit.success) {
        return { success: false as const, message: "Insufficient HOPE AI credits and SKY444T balance. Top up from /token-store.", meter };
      }
      await saveAiBalance({ ...balance, balanceMicroUsd: 0 });
    }
  }

  memory.aiEvents.push(event);
  await withDb(async (db) => {
    await db.insert(hopeAiUsageEvents).values({
      userId: event.userId,
      inputTokens: event.inputTokens,
      outputTokens: event.outputTokens,
      usageSource: event.usageSource,
      providerCostUsd: event.providerCostUsd.toFixed(10),
      billedMicroUsd: event.billedMicroUsd,
      marginMultiplier: event.marginMultiplier.toFixed(3),
    });
    return true;
  }, false);

  return { success: true as const, meter, remaining: input.userId ? await getHopeAiCreditSnapshot(input.userId) : null };
}

export async function topUpAiCreditsFromSky444t(userId: number, packId: string) {
  const pack = getAiCreditPack(packId);
  if (!pack) return { success: false as const, message: "Unknown AI credit pack." };
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "AI credit top-up is fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
  }
  const debit = await debitSky444t(userId, pack.sky444tCost, "hopeAiTopUp", pack.id);
  if (!debit.success) return debit;
  const balance = await ensureStarterAiCredits(userId);
  await saveAiBalance({ ...balance, balanceMicroUsd: balance.balanceMicroUsd + pack.microUsd });
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(() => growth.payAffiliateCommission({
      spenderUserId: userId,
      spendSky444t: pack.sky444tCost,
      kind: "hopeAiCredits",
      ref: `hope-ai:${pack.id}:${userId}:${Date.now()}`,
      platformTake: Math.max(1, Math.floor(pack.sky444tCost * 0.8)),
    }));
  } catch {
    // Affiliate commission stays best-effort after HOPE AI credit top-up.
  }
  return { success: true as const, pack, snapshot: await getHopeAiCreditSnapshot(userId) };
}

export async function getHopeAiUnitEconomics() {
  const dbEvents = await withDb(async (db) => {
    const rows = await db.select().from(hopeAiUsageEvents);
    return rows.map((row) => ({
      inputTokens: row.inputTokens,
      outputTokens: row.outputTokens,
      providerCostUsd: Number(row.providerCostUsd),
      billedMicroUsd: row.billedMicroUsd,
    }));
  }, [] as Array<{ inputTokens: number; outputTokens: number; providerCostUsd: number; billedMicroUsd: number }>);
  const events = dbEvents.length > 0 ? dbEvents : memory.aiEvents;
  return {
    ...unitEconomicsFromEvents(events),
    marginMultiplier: await getAiMarginMultiplier(),
    model: "llama-3.1-8b-instant",
    disclaimer: "HOPE AI unit economics use Groq list rates and sandbox billed credits. Figures are modeled when live usage metadata is unavailable.",
  };
}

export async function spendBoardsSocialSink(userId: number, sinkId: string, targetRef?: string) {
  const sink = BOARD_SOCIAL_SINKS.find((item) => item.id === sinkId);
  if (!sink) return { success: false as const, message: "Unknown boards/social sink." };
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Boards and social utility spends are fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
  }
  const debit = await debitSky444t(userId, sink.costSky444t, sink.id, targetRef);
  if (!debit.success) return debit;
  const row: SinkSpend = {
    userId,
    sinkId: sink.id,
    targetRef,
    amountSky444t: sink.costSky444t,
    utilityCents: sink.costSky444t * SKY444T_UTILITY_CREDIT_CENTS,
    createdAt: new Date(),
  };
  memory.sinks.push(row);
  await withDb(async (db) => {
    await db.insert(utilitySinkSpends).values(row);
    return true;
  }, false);
  return { success: true as const, sink, balance: debit.balance, utilityUsd: row.utilityCents / 100 };
}

export async function getUnifiedProfitBreakdown() {
  const orders = (await listAdminDropshipOrders()).orders.filter((order) => order.paymentStatus === "paid" || order.paymentMethod === "sky444t");
  const marketplaceRetailCents = orders.reduce((sum, order) => sum + order.retailTotalCents, 0);
  const marketplaceSupplierCostCents = orders.reduce((sum, order) => sum + order.supplierCostCents, 0);
  const ai = await getHopeAiUnitEconomics();
  const sinks = memory.sinks;
  let wagerGross = 0;
  let wagerPlatform = 0;
  let wagerCharity = 0;
  let wagerEvents = 0;
  let schoolGross = 0;
  let schoolPlatform = 0;
  let schoolCharity = 0;
  let schoolEvents = 0;
  try {
    const economy = await import("./economy-profitability-store");
    const dashboard = await economy.getEconomyDashboard();
    const recent = await economy.listRecentLedger(200);
    for (const row of recent) {
      if (row.stream === "charity_wager") {
        wagerGross += row.grossAmount;
        wagerPlatform += row.platformAmount;
        wagerCharity += row.charityAmount;
        wagerEvents += 1;
      }
      if (row.stream === "sky_school" || row.stream === "school") {
        schoolGross += row.grossAmount;
        schoolPlatform += row.platformAmount;
        schoolCharity += row.charityAmount;
        schoolEvents += 1;
      }
    }
    if (wagerEvents === 0 && dashboard.ledger) {
      // Keep zeros when no wager events are recorded yet.
    }
  } catch {
    // Economy tables may be unavailable before migration.
  }

  return buildUnifiedProfitBreakdown({
    wagerPlatformSky444t: wagerPlatform,
    wagerCharitySky444t: wagerCharity,
    wagerGrossSky444t: wagerGross,
    wagerEvents,
    marketplaceRetailCents,
    marketplaceSupplierCostCents,
    marketplaceEvents: orders.length,
    aiBilledUsd: ai.billedUsd,
    aiProviderCostUsd: ai.estimatedGroqCostUsd,
    aiEvents: ai.requestCount,
    schoolPlatformSky444t: schoolPlatform,
    schoolCharitySky444t: schoolCharity,
    schoolGrossSky444t: schoolGross,
    schoolEvents,
    boardsSocialSky444t: sinks.reduce((sum, row) => sum + row.amountSky444t, 0),
    boardsSocialEvents: sinks.length,
  });
}

export function quoteDropshipCrypto(sku: string, quantity: number, token: CryptoPaymentToken) {
  const product = getDropshipProduct(sku);
  if (!product) return null;
  const retail = product.retailPriceCents * quantity;
  return {
    sku,
    quantity,
    token,
    retailTotalCents: retail,
    quotedAmount: quoteCryptoAmount(retail, token),
    receivingWallet: DROPSHIP_RECEIVING_WALLET,
    sky444tAmount: sky444tDropshipPrice(product.retailPriceCents) * quantity,
  };
}
