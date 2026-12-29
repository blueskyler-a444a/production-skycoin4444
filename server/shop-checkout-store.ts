import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import { sendAuthEmail } from "./email-provider";
import { FOUNDER_ADMIN_PROFILE } from "./_core/admin-pgp";
import { getShopImport } from "@shared/dhgate-shop-imports";
import {
  dropshipOrders,
  shopCartItems,
  shopOrderEmailLog,
  shopProductReviews,
  stripeWebhookEvents,
} from "../drizzle/schema-extended";
import {
  CRYPTO_PAYMENT_TOKENS,
  DROPSHIP_RECEIVING_WALLET,
  quoteCryptoAmount,
  type CryptoPaymentToken,
  type DropshipFulfillmentStatus,
  type DropshipPaymentMethod,
} from "@shared/dropship-catalog";
import { memePaymentOptions } from "./meme-coin-store";
import {
  getShopSellable,
  mergeShopCarts,
  quoteShopTotals,
  shopStripeMode,
  type ShopCartLine,
} from "@shared/shop-checkout";
import { isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { debitSky444t } from "./ecosystem-pillars-store";
import { listDropshipProducts } from "./dropship-store";

export type ShopShipping = {
  name: string;
  line1: string;
  city: string;
  region: string;
  postal: string;
  country: string;
};

type ShopOrderRecord = {
  id: number;
  userId: number | null;
  buyerHandle: string;
  buyerEmail: string | null;
  guestAccessToken: string | null;
  shipping: ShopShipping;
  items: Array<{ sku: string; title: string; quantity: number; variant?: string; retailPriceCents: number; supplierCostCents: number; supplierUrl: string }>;
  paymentMethod: DropshipPaymentMethod;
  paymentStatus: string;
  fulfillmentStatus: DropshipFulfillmentStatus;
  trackingNumber: string | null;
  retailTotalCents: number;
  supplierCostCents: number;
  profitMarginCents: number;
  shippingCents: number;
  taxCents: number;
  sky444tAmount: number;
  cryptoToken: string | null;
  cryptoAmount: string | null;
  cryptoTxHash: string | null;
  stripeSessionId: string | null;
  createdAt: Date;
};

const memory = {
  carts: new Map<number, ShopCartLine[]>(),
  orders: [] as ShopOrderRecord[],
  nextOrderId: 90_000,
  webhookEvents: new Set<string>(),
  reviews: [] as Array<{ id: number; sku: string; userId: number; orderId: number; rating: number; body: string; createdAt: Date }>,
  nextReviewId: 1,
  emails: [] as Array<{ orderId: number; kind: string; toEmail: string }>,
  disputes: [] as Array<{ id: number; orderId: number; buyerEmail: string; reason: string; status: string; createdAt: string }>,
  nextDisputeId: 1,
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

function insertId(result: unknown): number {
  return Number((result as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId
    ?? (result as { insertId?: number }).insertId
    ?? 0);
}

function stripeClient() {
  const mode = shopStripeMode(process.env.STRIPE_SECRET_KEY);
  if (mode !== "test") return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY as string, { apiVersion: "2026-05-27.dahlia" as any });
}

function guestToken() {
  return randomBytes(18).toString("hex");
}

function publicOrder(order: ShopOrderRecord, includeSupplier = false) {
  return {
    id: order.id,
    buyerHandle: order.buyerHandle,
    buyerEmail: order.buyerEmail,
    shipping: order.shipping,
    items: order.items.map((item) => ({
      sku: item.sku,
      title: item.title,
      quantity: item.quantity,
      variant: item.variant,
      retailPriceCents: item.retailPriceCents,
      ...(includeSupplier ? { supplierUrl: item.supplierUrl, supplierCostCents: item.supplierCostCents } : {}),
    })),
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    trackingNumber: order.trackingNumber,
    retailTotalCents: order.retailTotalCents,
    shippingCents: order.shippingCents,
    taxCents: order.taxCents,
    grandTotalCents: order.retailTotalCents + order.shippingCents + order.taxCents,
    sky444tAmount: order.sky444tAmount,
    cryptoToken: order.cryptoToken,
    cryptoAmount: order.cryptoAmount,
    createdAt: order.createdAt,
  };
}

async function resolveLine(line: ShopCartLine) {
  const product = getShopSellable(line.sku);
  if (!product) return null;
  if (product.kind === "dropship" && (!Number.isSafeInteger(product.stock) || product.stock <= 0)) return null;
  if (product.kind === "dropship") {
    const listed = (await listDropshipProducts({ includeHidden: true })).find((item) => item.sku === line.sku);
    if (listed && "hidden" in listed && listed.hidden) return null;
    if (listed) {
      return {
        ...product,
        retailPriceCents: listed.retailPriceCents,
        sky444tPrice: listed.sky444tPrice,
        supplierCostCents: listed.supplierCostCents,
        supplierUrl: listed.supplierUrl,
      };
    }
  }
  return {
    ...product,
    supplierCostCents: product.kind === "dropship" ? Math.round(product.retailPriceCents / 1.44) : 0,
    supplierUrl: product.kind === "dropship" ? `https://www.dhgate.com/wholesale/search.do?searchkey=${encodeURIComponent(product.title)}` : "https://skycoin4444.com/admin",
  };
}

export async function getAccountCart(userId: number): Promise<ShopCartLine[]> {
  const dbRows = await withDb(async (db) => db.select().from(shopCartItems).where(eq(shopCartItems.userId, userId)), []);
  if (dbRows.length > 0) {
    return dbRows.map((row) => ({ sku: row.sku, quantity: row.quantity, ...(row.variant ? { variant: row.variant } : {}) }));
  }
  return memory.carts.get(userId) ?? [];
}

export async function saveAccountCart(userId: number, lines: ShopCartLine[]) {
  const normalized = mergeShopCarts(lines, []);
  memory.carts.set(userId, normalized);
  await withDb(async (db) => {
    await db.delete(shopCartItems).where(eq(shopCartItems.userId, userId));
    for (const line of normalized) {
      await db.insert(shopCartItems).values({
        userId,
        sku: line.sku,
        variant: line.variant ?? "",
        quantity: line.quantity,
      });
    }
    return true;
  }, false);
  return normalized;
}

export async function mergeGuestCartIntoAccount(userId: number, guestLines: ShopCartLine[]) {
  const account = await getAccountCart(userId);
  return saveAccountCart(userId, mergeShopCarts(guestLines, account));
}

export async function quoteCart(lines: ShopCartLine[], destination?: { country?: string; region?: string }) {
  const resolved = [];
  for (const line of mergeShopCarts(lines, [])) {
    const product = await resolveLine(line);
    if (!product) continue;
    resolved.push({
      ...line,
      title: product.title,
      retailPriceCents: product.retailPriceCents,
      sky444tPrice: product.sky444tPrice,
      digital: product.digital,
      image: product.image,
    });
  }
  return { lines: resolved, totals: quoteShopTotals(resolved, destination) };
}

async function persistShopOrder(order: ShopOrderRecord) {
  memory.orders.push(order);
  const dbId = await withDb(async (db) => {
    const result = await db.insert(dropshipOrders).values({
      userId: order.userId,
      buyerHandle: order.buyerHandle,
      buyerEmail: order.buyerEmail,
      guestAccessToken: order.guestAccessToken,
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
      shippingCents: order.shippingCents,
      taxCents: order.taxCents,
      sky444tAmount: order.sky444tAmount,
      cryptoToken: order.cryptoToken,
      cryptoAmount: order.cryptoAmount,
      cryptoTxHash: order.cryptoTxHash,
      stripeSessionId: order.stripeSessionId,
      receivingWallet: DROPSHIP_RECEIVING_WALLET,
    });
    return insertId(result);
  }, 0);
  if (dbId > 0) order.id = dbId;
  await emailFounderNewOrder(order);
  return order;
}

async function emailFounderNewOrder(order: ShopOrderRecord) {
  const lines = order.items.map((item) => {
    const imported = getShopImport(item.sku);
    return `- ${item.title}${item.variant ? ` (${item.variant})` : ""} × ${item.quantity} · sale $${(item.retailPriceCents / 100).toFixed(2)} · supplier $${(item.supplierCostCents / 100).toFixed(2)}${imported ? ` · store ${imported.supplierStore} · ${imported.supplierUrl}` : item.supplierUrl ? ` · ${item.supplierUrl}` : ""}`;
  });
  await sendAuthEmail({
    to: FOUNDER_ADMIN_PROFILE.email,
    subject: `New Super Shop order #${order.id} · ${order.paymentMethod} · ${order.paymentStatus}`,
    text: [
      `New Super Shop order #${order.id}`,
      `Buyer: ${order.buyerHandle}${order.buyerEmail ? ` · ${order.buyerEmail}` : ""}`,
      `Ship to: ${order.shipping.name}, ${order.shipping.line1}, ${order.shipping.city}, ${order.shipping.region} ${order.shipping.postal}, ${order.shipping.country}`,
      `Payment: ${order.paymentMethod} · ${order.paymentStatus}`,
      `Amount: $${((order.retailTotalCents + order.shippingCents + order.taxCents) / 100).toFixed(2)}`,
      `Supplier cost: $${(order.supplierCostCents / 100).toFixed(2)} · profit $${(order.profitMarginCents / 100).toFixed(2)}`,
      "",
      ...lines,
      "",
      "Open /admin to fulfill. Stripe stays in TEST mode.",
    ].join("\n"),
  });
}

export async function recordExternalShopOrder(input: {
  userId: number | null;
  buyerHandle: string;
  buyerEmail: string | null;
  sku: string;
  title: string;
  retailPriceCents: number;
  supplierCostCents: number;
  supplierUrl: string;
  paymentMethod: DropshipPaymentMethod;
  paymentStatus: string;
  stripeSessionId?: string | null;
  digital?: boolean;
  shippingCents?: number;
}) {
  const order: ShopOrderRecord = {
    id: memory.nextOrderId++,
    userId: input.userId,
    buyerHandle: input.buyerHandle,
    buyerEmail: input.buyerEmail,
    guestAccessToken: null,
    shipping: input.digital
      ? { name: input.buyerHandle, line1: "Digital delivery", city: "n/a", region: "n/a", postal: "00000", country: "US" }
      : { name: input.buyerHandle, line1: "Address collected at Stripe TEST checkout", city: "Pending", region: "Pending", postal: "00000", country: "US" },
    items: [{
      sku: input.sku,
      title: input.title,
      quantity: 1,
      retailPriceCents: input.retailPriceCents,
      supplierCostCents: input.supplierCostCents,
      supplierUrl: input.supplierUrl,
    }],
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    fulfillmentStatus: "pending",
    trackingNumber: null,
    retailTotalCents: input.retailPriceCents,
    supplierCostCents: input.supplierCostCents,
    profitMarginCents: input.retailPriceCents - input.supplierCostCents,
    shippingCents: input.shippingCents ?? 0,
    taxCents: 0,
    sky444tAmount: 0,
    cryptoToken: null,
    cryptoAmount: null,
    cryptoTxHash: null,
    stripeSessionId: input.stripeSessionId ?? null,
    createdAt: new Date(),
  };
  await persistShopOrder(order);
  return order;
}

export function listShopOrdersForAdmin() {
  return [...memory.orders].reverse();
}

async function updateShopOrder(order: ShopOrderRecord) {
  const memoryOrder = memory.orders.find((row) => row.id === order.id);
  if (memoryOrder) Object.assign(memoryOrder, order);
  await withDb(async (db) => {
    await db.update(dropshipOrders).set({
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
      stripeSessionId: order.stripeSessionId,
      buyerEmail: order.buyerEmail,
    }).where(eq(dropshipOrders.id, order.id));
    return true;
  }, false);
}

function hydrateDbOrder(row: typeof dropshipOrders.$inferSelect): ShopOrderRecord {
  return {
    id: row.id,
    userId: row.userId ?? null,
    buyerHandle: row.buyerHandle,
    buyerEmail: row.buyerEmail ?? null,
    guestAccessToken: row.guestAccessToken ?? null,
    shipping: {
      name: row.shippingName,
      line1: row.shippingLine1,
      city: row.shippingCity,
      region: row.shippingRegion,
      postal: row.shippingPostal,
      country: row.shippingCountry,
    },
    items: Array.isArray(row.itemsJson) ? row.itemsJson as ShopOrderRecord["items"] : [],
    paymentMethod: row.paymentMethod as DropshipPaymentMethod,
    paymentStatus: row.paymentStatus,
    fulfillmentStatus: row.fulfillmentStatus as DropshipFulfillmentStatus,
    trackingNumber: null,
    retailTotalCents: row.retailTotalCents,
    supplierCostCents: row.supplierCostCents,
    profitMarginCents: row.profitMarginCents,
    shippingCents: row.shippingCents ?? 0,
    taxCents: row.taxCents ?? 0,
    sky444tAmount: row.sky444tAmount,
    cryptoToken: row.cryptoToken,
    cryptoAmount: row.cryptoAmount,
    cryptoTxHash: row.cryptoTxHash,
    stripeSessionId: row.stripeSessionId,
    createdAt: row.createdAt,
  };
}

export async function findShopOrder(orderId: number): Promise<ShopOrderRecord | null> {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(dropshipOrders).where(eq(dropshipOrders.id, orderId)).limit(1);
    return rows[0] ? hydrateDbOrder(rows[0]) : null;
  }, null);
  return dbRow ?? memory.orders.find((order) => order.id === orderId) ?? null;
}

export async function getShopOrderForViewer(input: { orderId: number; userId?: number | null; guestToken?: string | null; email?: string | null }) {
  const order = await findShopOrder(input.orderId);
  if (!order) return null;
  if (input.userId && order.userId === input.userId) return publicOrder(order);
  if (input.guestToken && order.guestAccessToken && input.guestToken === order.guestAccessToken) return publicOrder(order);
  if (input.email && order.buyerEmail && input.email.trim().toLowerCase() === order.buyerEmail.toLowerCase() && input.guestToken && input.guestToken === order.guestAccessToken) {
    return publicOrder(order);
  }
  return null;
}

export async function trackShopOrder(input: { orderId: number; email: string }) {
  const order = await findShopOrder(input.orderId);
  if (!order?.buyerEmail || order.buyerEmail.toLowerCase() !== input.email.trim().toLowerCase()) return null;
  return {
    id: order.id,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    trackingNumber: order.trackingNumber,
    items: order.items.map((item) => ({ sku: item.sku, title: item.title, quantity: item.quantity, variant: item.variant })),
  };
}

export async function requestShopDispute(input: { orderId: number; email: string; reason: string; userId?: number | null; guestToken?: string | null }) {
  const order = await findShopOrder(input.orderId);
  if (!order) return { success: false as const, message: "Order not found." };
  const emailOk = order.buyerEmail && order.buyerEmail.toLowerCase() === input.email.trim().toLowerCase();
  const ownerOk = Boolean(input.userId && order.userId === input.userId);
  const tokenOk = Boolean(input.guestToken && order.guestAccessToken && input.guestToken === order.guestAccessToken);
  if (!emailOk && !ownerOk && !tokenOk) return { success: false as const, message: "Order email does not match." };
  const reason = input.reason.trim().slice(0, 1000);
  if (reason.length < 8) return { success: false as const, message: "Please describe the refund or dispute in a bit more detail." };
  const dispute = {
    id: memory.nextDisputeId++,
    orderId: order.id,
    buyerEmail: order.buyerEmail || input.email.trim().toLowerCase(),
    reason,
    status: "requested",
    createdAt: new Date().toISOString(),
  };
  memory.disputes.push(dispute);
  return { success: true as const, dispute };
}

export function listShopDisputes() {
  return [...memory.disputes].reverse();
}

export async function listShopOrdersForUser(userId: number) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(dropshipOrders).where(eq(dropshipOrders.userId, userId)).orderBy(desc(dropshipOrders.createdAt)).limit(100);
    return rows.map(hydrateDbOrder);
  }, [] as ShopOrderRecord[]);
  const source = dbRows.length > 0 ? dbRows : memory.orders.filter((order) => order.userId === userId).reverse();
  return source.map((order) => publicOrder(order));
}

function orderEmailBody(order: ShopOrderRecord, headline: string) {
  const items = order.items.map((item) => `- ${item.title}${item.variant ? ` (${item.variant})` : ""} × ${item.quantity}`).join("\n");
  return [
    headline,
    "",
    `Order #${order.id}`,
    `Payment: ${order.paymentMethod} · ${order.paymentStatus}`,
    `Fulfillment: ${order.fulfillmentStatus}${order.trackingNumber ? ` · tracking ${order.trackingNumber}` : ""}`,
    "",
    items,
    "",
    `Subtotal $${(order.retailTotalCents / 100).toFixed(2)}`,
    `Shipping $${(order.shippingCents / 100).toFixed(2)}`,
    `Tax estimate $${(order.taxCents / 100).toFixed(2)}`,
    `Total $${((order.retailTotalCents + order.shippingCents + order.taxCents) / 100).toFixed(2)}`,
    "",
    "SKY444T is a $0-value Sepolia testnet utility credit, not an investment.",
    "Stripe charges, when used, stay in TEST mode.",
    `Track this order at /orders/${order.id}`,
  ].join("\n");
}

export async function emailShopBuyer(order: ShopOrderRecord, kind: string, headline: string) {
  const to = order.buyerEmail?.trim();
  if (!to) return { sent: false as const, reason: "missing-email" };
  const sent = await sendAuthEmail({
    to,
    subject: `${headline} · Super Shop order #${order.id}`,
    text: orderEmailBody(order, headline),
  });
  memory.emails.push({ orderId: order.id, kind, toEmail: to });
  await withDb(async (db) => {
    await db.insert(shopOrderEmailLog).values({ orderId: order.id, kind, toEmail: to });
    return true;
  }, false);
  return { sent };
}

export async function checkoutShopCart(input: {
  userId: number | null;
  buyerHandle: string;
  buyerEmail: string;
  lines: ShopCartLine[];
  shipping: ShopShipping;
  paymentMethod: DropshipPaymentMethod;
  cryptoToken?: CryptoPaymentToken;
  cryptoTxHash?: string;
  origin?: string;
}) {
  const email = input.buyerEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false as const, message: "Enter a valid email for the order confirmation." };
  }
  const quoted = await quoteCart(input.lines, input.shipping);
  if (quoted.lines.length === 0) return { success: false as const, message: "Your cart is empty." };

  const items = [];
  let supplierCostCents = 0;
  for (const line of quoted.lines) {
    const product = await resolveLine(line);
    if (!product) return { success: false as const, message: `Unknown SKU ${line.sku}.` };
    items.push({
      sku: product.sku,
      title: product.title,
      quantity: line.quantity,
      variant: line.variant,
      retailPriceCents: product.retailPriceCents,
      supplierCostCents: product.supplierCostCents,
      supplierUrl: product.supplierUrl,
    });
    supplierCostCents += product.supplierCostCents * line.quantity;
  }

  const order: ShopOrderRecord = {
    id: memory.nextOrderId++,
    userId: input.userId,
    buyerHandle: input.buyerHandle,
    buyerEmail: email,
    guestAccessToken: input.userId ? null : guestToken(),
    shipping: input.shipping,
    items,
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending_payment",
    fulfillmentStatus: "pending",
    trackingNumber: null,
    retailTotalCents: quoted.totals.subtotalCents,
    supplierCostCents,
    profitMarginCents: quoted.totals.subtotalCents - supplierCostCents,
    shippingCents: quoted.totals.shippingCents,
    taxCents: quoted.totals.taxCents,
    sky444tAmount: quoted.totals.sky444tAmount,
    cryptoToken: null,
    cryptoAmount: null,
    cryptoTxHash: null,
    stripeSessionId: null,
    createdAt: new Date(),
  };

  if (input.paymentMethod === "sky444t") {
    if (!input.userId) return { success: false as const, message: "Sign in to spend SKY444T utility credits." };
    if (!isFinancialSandboxEnabled()) {
      return { success: false as const, message: "SKY444T checkout is fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
    }
    const debit = await debitSky444t(input.userId, order.sky444tAmount, "shopCheckout", items.map((item) => item.sku).join(","));
    if (!debit.success) return debit;
    order.paymentStatus = "paid";
  } else if (input.paymentMethod === "crypto") {
    const token = input.cryptoToken ?? "USDC";
    if (!CRYPTO_PAYMENT_TOKENS.includes(token)) return { success: false as const, message: "Unsupported crypto token." };
    if (token === "DOGE" || token === "TRUMP") {
      const coin = token === "DOGE" ? "doge" : "trump";
      const { memeReceiveAddress } = await import("./wallets");
      const receiveAddress = memeReceiveAddress(coin);
      if (!receiveAddress) {
        return { success: false as const, message: `${token} checkout is hidden until ${token === "DOGE" ? "DOGE_RECEIVE_ADDRESS" : "TRUMP_SOL_RECEIVE_ADDRESS"} is set.` };
      }
      order.cryptoToken = token;
      order.paymentStatus = "pending_payment";
      await persistShopOrder(order);
      const { createMemePayment } = await import("./meme-coin-store");
      const payment = await createMemePayment({
        userId: input.userId ?? 0,
        coin,
        usdCents: quoted.totals.totalCents,
        purpose: "shop",
        purposeRef: String(order.id),
      });
      if (!payment.success) return payment;
      order.cryptoAmount = payment.payment.quotedAmount;
      await updateShopOrder(order);
      return {
        success: true as const,
        orderId: order.id,
        guestAccessToken: order.guestAccessToken,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        totals: quoted.totals,
        memePayment: payment.payment,
        message: `${token} quote locked for 15 minutes. Send the exact amount to the receive address.`,
      };
    }
    if (!input.cryptoTxHash || !/^0x[a-fA-F0-9]{64}$/.test(input.cryptoTxHash)) {
      return { success: false as const, message: "Submit a 0x transaction hash for admin verification." };
    }
    order.cryptoToken = token;
    order.cryptoAmount = quoteCryptoAmount(quoted.totals.totalCents, token);
    order.cryptoTxHash = input.cryptoTxHash;
    order.paymentStatus = "awaiting_tx_verification";
  } else {
    const mode = shopStripeMode(process.env.STRIPE_SECRET_KEY);
    if (mode === "blocked-live") {
      return { success: false as const, message: "Live Stripe keys are blocked. Super Shop checkout accepts TEST mode keys only." };
    }
    const stripe = stripeClient();
    if (!stripe) {
      await persistShopOrder(order);
      return {
        success: false as const,
        message: "Stripe TEST checkout is not configured (STRIPE_SECRET_KEY missing or not a test key). Order saved as pending payment.",
        orderId: order.id,
        guestAccessToken: order.guestAccessToken,
      };
    }
    await persistShopOrder(order);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      success_url: `${input.origin || "http://localhost:3000"}/orders/${order.id}?paid=1${order.guestAccessToken ? `&token=${order.guestAccessToken}` : ""}`,
      cancel_url: `${input.origin || "http://localhost:3000"}/shop/checkout?canceled=1`,
      line_items: [
        ...items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: "usd",
            unit_amount: item.retailPriceCents,
            product_data: { name: item.variant ? `${item.title} (${item.variant})` : item.title },
          },
        })),
        ...(order.shippingCents > 0 ? [{
          quantity: 1,
          price_data: { currency: "usd", unit_amount: order.shippingCents, product_data: { name: "Shipping estimate" } },
        }] : []),
        ...(order.taxCents > 0 ? [{
          quantity: 1,
          price_data: { currency: "usd", unit_amount: order.taxCents, product_data: { name: "Tax estimate" } },
        }] : []),
      ],
      metadata: { kind: "shop", orderId: String(order.id), userId: String(input.userId ?? 0) },
    });
    order.stripeSessionId = session.id;
    await updateShopOrder(order);
    return {
      success: true as const,
      orderId: order.id,
      guestAccessToken: order.guestAccessToken,
      checkoutMode: "stripe" as const,
      url: session.url,
      message: "Stripe TEST checkout session created. Confirmation email sends after payment.",
    };
  }

  await persistShopOrder(order);
  if (order.paymentStatus === "paid" || order.paymentStatus === "awaiting_tx_verification") {
    await emailShopBuyer(order, "confirmation", order.paymentStatus === "paid" ? "Order confirmed" : "Order received");
  }
  if (input.userId) await saveAccountCart(input.userId, []);
  return {
    success: true as const,
    orderId: order.id,
    guestAccessToken: order.guestAccessToken,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    totals: quoted.totals,
    message: input.paymentMethod === "crypto"
      ? "Crypto payment queued for admin verification. A confirmation email is on the way."
      : "SKY444T utility credits deducted. Order routed to admin fulfillment.",
  };
}

export async function markShopOrderPaidFromStripeSession(sessionId?: string | null) {
  if (!sessionId) return { success: false as const };
  const order = memory.orders.find((row) => row.stripeSessionId === sessionId)
    ?? (await withDb(async (db) => {
      const rows = await db.select().from(dropshipOrders).where(eq(dropshipOrders.stripeSessionId, sessionId)).limit(1);
      return rows[0] ? hydrateDbOrder(rows[0]) : null;
    }, null));
  if (!order) return { success: false as const };
  return markShopOrderPaidFromStripe(order.id, sessionId);
}

export async function markShopOrderPaidFromStripe(orderId: number, sessionId?: string | null) {
  const order = await findShopOrder(orderId);
  if (!order) return { success: false as const, duplicate: false, message: "Order not found." };
  if (order.paymentStatus === "paid") return { success: true as const, duplicate: true, orderId };
  order.paymentStatus = "paid";
  if (sessionId) order.stripeSessionId = sessionId;
  await updateShopOrder(order);
  await emailShopBuyer(order, "confirmation", "Payment received");
  if (order.userId) await saveAccountCart(order.userId, []);
  return { success: true as const, duplicate: false, orderId };
}

export async function rememberStripeWebhookEvent(eventId: string, eventType: string): Promise<"new" | "duplicate"> {
  if (memory.webhookEvents.has(eventId)) return "duplicate";
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (existing) {
    memory.webhookEvents.add(eventId);
    return "duplicate";
  }
  memory.webhookEvents.add(eventId);
  await withDb(async (db) => {
    await db.insert(stripeWebhookEvents).values({ eventId, eventType });
    return true;
  }, false);
  return "new";
}

export async function stripeWebhookAlreadyProcessed(eventId: string): Promise<boolean> {
  if (memory.webhookEvents.has(eventId)) return true;
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (existing) {
    memory.webhookEvents.add(eventId);
    return true;
  }
  return false;
}

export async function handleShopStripeEvent(event: { id: string; type: string; data?: { object?: Record<string, unknown> } }) {
  if (await stripeWebhookAlreadyProcessed(event.id)) return { received: true as const, duplicate: true as const };
  if (event.type === "checkout.session.completed") {
    const session = event.data?.object ?? {};
    const metadata = (session.metadata ?? {}) as Record<string, string>;
    if (metadata.kind === "shop" || metadata.kind === "dropship" || metadata.kind === "originals" || metadata.kind === "bundle") {
      const orderId = Number(metadata.orderId || 0);
      if (orderId > 0) await markShopOrderPaidFromStripe(orderId, String(session.id ?? ""));
      else await markShopOrderPaidFromStripeSession(String(session.id ?? ""));
    }
  }
  await rememberStripeWebhookEvent(event.id, event.type);
  return { received: true as const, duplicate: false as const };
}

export async function notifyShopFulfillmentChange(orderId: number, status: DropshipFulfillmentStatus, trackingNumber?: string | null) {
  const order = await findShopOrder(orderId);
  if (!order) return { success: false as const, message: "Order not found." };
  order.fulfillmentStatus = status === "ordered" ? "ordered_from_supplier" : status;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  await updateShopOrder(order);
  const labels: Record<string, string> = {
    pending: "Order update",
    ordered: "Ordered from supplier",
    ordered_from_supplier: "Ordered from supplier",
    shipped: "Your order shipped",
    delivered: "Your order was delivered",
    refunded: "Your order was refunded",
    paid: "Payment confirmed",
  };
  await emailShopBuyer(order, `status:${order.fulfillmentStatus}`, labels[status] ?? "Order update");
  return { success: true as const, orderId, fulfillmentStatus: order.fulfillmentStatus };
}

export async function listShopReviews(sku: string) {
  const dbRows = await withDb(async (db) => db.select().from(shopProductReviews).where(eq(shopProductReviews.sku, sku)).orderBy(desc(shopProductReviews.createdAt)).limit(50), []);
  const source = dbRows.length > 0 ? dbRows : memory.reviews.filter((row) => row.sku === sku);
  return source.map((row) => ({ id: row.id, sku: row.sku, rating: row.rating, body: row.body, createdAt: row.createdAt }));
}

export async function addShopReview(input: { userId: number; sku: string; rating: number; body: string }) {
  const orders = await listShopOrdersForUser(input.userId);
  const eligible = orders.find((order) => order.fulfillmentStatus === "delivered" && order.items.some((item) => item.sku === input.sku));
  if (!eligible) return { success: false as const, message: "Reviews open after a delivered order that includes this item." };
  const rating = Math.max(1, Math.min(5, Math.floor(input.rating)));
  const body = input.body.trim().slice(0, 1000);
  if (body.length < 8) return { success: false as const, message: "Write a short review of at least 8 characters." };
  const row = { id: memory.nextReviewId++, sku: input.sku, userId: input.userId, orderId: eligible.id, rating, body, createdAt: new Date() };
  memory.reviews.push(row);
  await withDb(async (db) => {
    await db.insert(shopProductReviews).values(row).onDuplicateKeyUpdate({ set: { rating, body, orderId: eligible.id } });
    return true;
  }, false);
  return { success: true as const, review: row };
}

export function shopCheckoutPublicConfig() {
  return {
    stripeMode: shopStripeMode(process.env.STRIPE_SECRET_KEY),
    stripeTestReady: shopStripeMode(process.env.STRIPE_SECRET_KEY) === "test",
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    sky444tDisclaimer: "SKY444T is a $0-value Sepolia testnet utility credit, not an investment.",
    memePayments: memePaymentOptions(),
  };
}

export async function markShopOrderPaidFromMeme(orderId: number) {
  const order = await findShopOrder(orderId);
  if (!order) return { success: false as const, message: "Order not found." };
  if (order.paymentStatus === "paid") return { success: true as const, orderId };
  order.paymentStatus = "paid";
  await updateShopOrder(order);
  await emailShopBuyer(order, "confirmation", "Payment received");
  if (order.userId) await saveAccountCart(order.userId, []);
  return { success: true as const, orderId };
}

export async function findOrderByStripeSession(sessionId: string) {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(dropshipOrders).where(eq(dropshipOrders.stripeSessionId, sessionId)).limit(1);
    return rows[0] ? hydrateDbOrder(rows[0]) : null;
  }, null);
  return dbRow ?? memory.orders.find((order) => order.stripeSessionId === sessionId) ?? null;
}

export async function resetShopCheckoutMemoryForTests() {
  memory.carts.clear();
  memory.orders.length = 0;
  memory.webhookEvents.clear();
  memory.reviews.length = 0;
  memory.emails.length = 0;
  await withDb(async (db) => {
    await db.delete(shopCartItems);
    await db.delete(stripeWebhookEvents);
    await db.delete(shopProductReviews);
    await db.delete(shopOrderEmailLog);
    return true;
  }, false);
}

export function peekShopEmailLog() {
  return [...memory.emails];
}
