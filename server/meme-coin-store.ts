import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import QRCode from "qrcode";
import { getDb, getUserById } from "./db";
import {
  memeCoinPayments,
  memeCoinPriceAlerts,
  memeCoinShopOrders,
} from "../drizzle/schema-extended";
import {
  classifyMemePayment,
  paymentFulfillsOrder,
  quoteExpiry,
  requiredConfirmations,
  uniqueQuotedAmount,
  type MemePaymentPurpose,
  type MemePaymentStatus,
} from "@shared/meme-coin-payments";
import { MEME_COINS, MEME_COIN_DISCLAIMER, isPayableMemeCoin, type PayableMemeCoinId } from "@shared/meme-coins";
import { isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { getLiveMemeUsdPrice } from "./meme-coin-prices";
import {
  findSolanaIncoming,
  listDogeIncoming,
  memeReceiveAddress,
  memeReceiveConfigured,
  randomSolanaReference,
} from "./wallets";
import { pushNotification } from "./growth-store";
import { sendAuthEmail } from "./email-provider";

export type MemePaymentRow = {
  id: number;
  publicId: string;
  userId: number;
  purpose: MemePaymentPurpose;
  purposeRef: string;
  coin: PayableMemeCoinId;
  usdCents: number;
  quotedAmount: string;
  quotedPriceUsd: string;
  receiveAddress: string;
  referenceKey: string | null;
  status: MemePaymentStatus;
  receivedAmount: string | null;
  confirmations: number;
  txId: string | null;
  expiresAt: Date;
  createdAt: Date;
};

type AlertRow = {
  id: number;
  userId: number;
  coin: PayableMemeCoinId;
  direction: "above" | "below";
  targetUsd: string;
  active: boolean;
  triggeredAt: Date | null;
  createdAt: Date;
};

type ShopOrderRow = {
  id: number;
  userId: number;
  paymentPublicId: string;
  cartJson: string;
  usdCents: number;
  status: string;
  createdAt: Date;
};

const memory = {
  nextPaymentId: 1,
  nextAlertId: 1,
  nextShopId: 1,
  payments: [] as MemePaymentRow[],
  alerts: [] as AlertRow[],
  shopOrders: [] as ShopOrderRow[],
  tipLedger: [] as Array<{ senderId: number; recipientId: number; usdCents: number; coin: PayableMemeCoinId; paymentPublicId: string }>,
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

export function resetMemeCoinMemory() {
  memory.nextPaymentId = 1;
  memory.nextAlertId = 1;
  memory.nextShopId = 1;
  memory.payments = [];
  memory.alerts = [];
  memory.shopOrders = [];
  memory.tipLedger = [];
}

export function memePaymentOptions(env: NodeJS.ProcessEnv = process.env) {
  const configured = memeReceiveConfigured(env);
  return {
    financialFeaturesEnabled: isFinancialSandboxEnabled(env.ENABLE_FINANCIAL_FEATURES),
    doge: configured.doge,
    trump: configured.trump,
    needsConfig: {
      doge: !configured.doge,
      trump: !configured.trump,
    },
    envVars: {
      doge: "DOGE_RECEIVE_ADDRESS",
      trump: "TRUMP_SOL_RECEIVE_ADDRESS",
    },
    disclaimer: MEME_COIN_DISCLAIMER,
  };
}

function paymentUri(row: MemePaymentRow): string {
  if (row.coin === "doge") {
    return `dogecoin:${row.receiveAddress}?amount=${row.quotedAmount}`;
  }
  const mint = MEME_COINS.trump.mint;
  const reference = row.referenceKey ? `&reference=${row.referenceKey}` : "";
  return `solana:${row.receiveAddress}?amount=${row.quotedAmount}&spl-token=${mint}${reference}`;
}

async function qrSvg(uri: string): Promise<string> {
  return QRCode.toString(uri, { type: "svg", margin: 1, width: 196 });
}

async function persistPayment(row: MemePaymentRow) {
  memory.payments.unshift(row);
  await withDb(async (db) => {
    await db.insert(memeCoinPayments).values({
      publicId: row.publicId,
      userId: row.userId,
      purpose: row.purpose,
      purposeRef: row.purposeRef,
      coin: row.coin,
      usdCents: row.usdCents,
      quotedAmount: row.quotedAmount,
      quotedPriceUsd: row.quotedPriceUsd,
      receiveAddress: row.receiveAddress,
      referenceKey: row.referenceKey,
      status: row.status,
      receivedAmount: row.receivedAmount,
      confirmations: row.confirmations,
      txId: row.txId,
      expiresAt: row.expiresAt,
    });
    return true;
  }, false);
}

async function updatePayment(row: MemePaymentRow) {
  const existing = memory.payments.find((item) => item.publicId === row.publicId);
  if (existing) Object.assign(existing, row);
  await withDb(async (db) => {
    await db.update(memeCoinPayments).set({
      status: row.status,
      receivedAmount: row.receivedAmount,
      confirmations: row.confirmations,
      txId: row.txId,
    }).where(eq(memeCoinPayments.publicId, row.publicId));
    return true;
  }, false);
}

export async function createMemePayment(input: {
  userId: number;
  coin: string;
  usdCents: number;
  purpose: MemePaymentPurpose;
  purposeRef: string;
  now?: number;
}) {
  if (!isPayableMemeCoin(input.coin)) {
    return { success: false as const, message: "Choose DOGE or TRUMP." };
  }
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Meme-coin checkout stays fail-closed while ENABLE_FINANCIAL_FEATURES is false." };
  }
  const receiveAddress = memeReceiveAddress(input.coin);
  if (!receiveAddress) {
    return {
      success: false as const,
      hidden: true as const,
      message: input.coin === "doge"
        ? "DOGE checkout needs DOGE_RECEIVE_ADDRESS."
        : "TRUMP checkout needs TRUMP_SOL_RECEIVE_ADDRESS.",
    };
  }
  if (!Number.isInteger(input.usdCents) || input.usdCents < 1) {
    return { success: false as const, message: "USD amount must be a positive cent value." };
  }
  const price = await getLiveMemeUsdPrice(input.coin);
  if (!price || price <= 0) {
    return { success: false as const, message: "Live meme-coin price is unavailable. Try again shortly." };
  }
  const now = input.now ?? Date.now();
  const publicId = nanoid(16);
  const nonce = memory.nextPaymentId;
  const quotedAmount = uniqueQuotedAmount(input.usdCents / 100 / price, nonce, MEME_COINS[input.coin].decimals);
  const row: MemePaymentRow = {
    id: memory.nextPaymentId++,
    publicId,
    userId: input.userId,
    purpose: input.purpose,
    purposeRef: input.purposeRef,
    coin: input.coin,
    usdCents: input.usdCents,
    quotedAmount,
    quotedPriceUsd: price.toFixed(8),
    receiveAddress,
    referenceKey: input.coin === "trump" ? randomSolanaReference() : null,
    status: "pending",
    receivedAmount: null,
    confirmations: 0,
    txId: null,
    expiresAt: new Date(quoteExpiry(now)),
    createdAt: new Date(now),
  };
  await persistPayment(row);
  return {
    success: true as const,
    payment: await publicPayment(row),
  };
}

export async function publicPayment(row: MemePaymentRow) {
  const uri = paymentUri(row);
  return {
    publicId: row.publicId,
    coin: row.coin,
    purpose: row.purpose,
    purposeRef: row.purposeRef,
    usdCents: row.usdCents,
    quotedAmount: row.quotedAmount,
    quotedPriceUsd: row.quotedPriceUsd,
    receiveAddress: row.receiveAddress,
    referenceKey: row.referenceKey,
    status: row.status,
    receivedAmount: row.receivedAmount,
    confirmations: row.confirmations,
    requiredConfirmations: requiredConfirmations(row.coin),
    txId: row.txId,
    expiresAt: row.expiresAt.toISOString(),
    uri,
    qrSvg: await qrSvg(uri),
    disclaimer: MEME_COIN_DISCLAIMER,
  };
}

async function loadPayment(publicId: string): Promise<MemePaymentRow | null> {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(memeCoinPayments).where(eq(memeCoinPayments.publicId, publicId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (dbRow) {
    return {
      id: dbRow.id,
      publicId: dbRow.publicId,
      userId: dbRow.userId,
      purpose: dbRow.purpose as MemePaymentPurpose,
      purposeRef: dbRow.purposeRef,
      coin: dbRow.coin as PayableMemeCoinId,
      usdCents: dbRow.usdCents,
      quotedAmount: dbRow.quotedAmount,
      quotedPriceUsd: dbRow.quotedPriceUsd,
      receiveAddress: dbRow.receiveAddress,
      referenceKey: dbRow.referenceKey,
      status: dbRow.status as MemePaymentStatus,
      receivedAmount: dbRow.receivedAmount,
      confirmations: dbRow.confirmations,
      txId: dbRow.txId,
      expiresAt: dbRow.expiresAt,
      createdAt: dbRow.createdAt,
    };
  }
  return memory.payments.find((row) => row.publicId === publicId) ?? null;
}

export async function getMemePayment(publicId: string, userId?: number) {
  const row = await loadPayment(publicId);
  if (!row) return null;
  if (userId && row.userId !== userId) return null;
  return publicPayment(row);
}

type ObservedPayment = { amount: number; confirmations: number; txId: string };

async function observePayment(row: MemePaymentRow): Promise<ObservedPayment | null> {
  const quoted = Number(row.quotedAmount);
  if (row.coin === "doge") {
    const incoming = await listDogeIncoming(row.receiveAddress);
    const match = incoming.find((tx) => Math.abs(tx.amount - quoted) < 1e-8)
      ?? incoming.find((tx) => tx.amount + 1e-8 >= quoted)
      ?? incoming[0];
    if (!match) return null;
    return { amount: match.amount, confirmations: match.confirmations, txId: match.txid };
  }
  const incoming = await findSolanaIncoming({
    receiveAddress: row.receiveAddress,
    reference: row.referenceKey,
  });
  const match = incoming.find((tx) => tx.memoOrReference === row.referenceKey)
    ?? incoming.find((tx) => Math.abs(tx.amount - quoted) < 1e-6)
    ?? incoming[0];
  if (!match) return null;
  return { amount: match.amount, confirmations: match.confirmations, txId: match.signature };
}

async function settlePurpose(row: MemePaymentRow) {
  if (!paymentFulfillsOrder(row.status) && row.status !== "underpaid" && row.status !== "expired") return;
  if (row.purpose === "shop") {
    const next = paymentFulfillsOrder(row.status) ? "paid" : row.status;
    const order = memory.shopOrders.find((item) => item.paymentPublicId === row.publicId);
    if (order) order.status = next;
    await withDb(async (db) => {
      await db.update(memeCoinShopOrders).set({ status: next }).where(eq(memeCoinShopOrders.paymentPublicId, row.publicId));
      return true;
    }, false);
    const orderId = Number(row.purposeRef);
    if (paymentFulfillsOrder(row.status) && Number.isInteger(orderId) && orderId > 0) {
      const { markShopOrderPaidFromMeme } = await import("./shop-checkout-store");
      await markShopOrderPaidFromMeme(orderId);
    }
  }
  if (row.purpose === "dropship" && paymentFulfillsOrder(row.status)) {
    const { verifyDropshipCryptoPayment } = await import("./dropship-store");
    const orderId = Number(row.purposeRef);
    if (Number.isInteger(orderId) && orderId > 0) {
      await verifyDropshipCryptoPayment(orderId, true);
    }
  }
  if (row.purpose === "tip" && paymentFulfillsOrder(row.status)) {
    const recipientId = Number(row.purposeRef);
    if (!memory.tipLedger.some((tip) => tip.paymentPublicId === row.publicId)) {
      memory.tipLedger.push({
        senderId: row.userId,
        recipientId,
        usdCents: row.usdCents,
        coin: row.coin,
        paymentPublicId: row.publicId,
      });
    }
    if (Number.isInteger(recipientId) && recipientId > 0) {
      await pushNotification({
        userId: recipientId,
        kind: "memeTip",
        title: `${row.coin.toUpperCase()} tip confirmed`,
        body: `A ${row.quotedAmount} ${row.coin.toUpperCase()} tip reached the receive wallet. This is not cash and not an investment.`,
        href: "/activity",
      });
    }
    await awardMemeCoinBadge(row.userId);
  }
}

async function awardMemeCoinBadge(userId: number) {
  const { awardProfileBadge } = await import("./habit-loops-store");
  await awardProfileBadge(userId, "meme-coin");
}

export async function refreshMemePayment(publicId: string, now = Date.now()) {
  const row = await loadPayment(publicId);
  if (!row) return null;
  if (row.status === "paid" || row.status === "overpaid") return publicPayment(row);
  const observed = await observePayment(row);
  const received = observed?.amount ?? Number(row.receivedAmount ?? 0);
  const confirmations = observed?.confirmations ?? row.confirmations;
  const status = classifyMemePayment({
    quotedAmount: Number(row.quotedAmount),
    receivedAmount: received,
    confirmations,
    requiredConfirmations: requiredConfirmations(row.coin),
    expiresAt: row.expiresAt.getTime(),
    now,
  });
  const next: MemePaymentRow = {
    ...row,
    status,
    receivedAmount: received > 0 ? String(received) : row.receivedAmount,
    confirmations,
    txId: observed?.txId ?? row.txId,
  };
  if (next.status !== row.status || next.txId !== row.txId || next.confirmations !== row.confirmations) {
    await updatePayment(next);
    await settlePurpose(next);
  }
  return publicPayment(next);
}

export async function pollOpenMemePayments() {
  const open = memory.payments.filter((row) => row.status === "pending" || row.status === "confirming");
  const dbOpen = await withDb(async (db) => {
    const rows = await db.select().from(memeCoinPayments);
    return rows.filter((row) => row.status === "pending" || row.status === "confirming").map((row) => row.publicId);
  }, [] as string[]);
  const ids = new Set([...open.map((row) => row.publicId), ...dbOpen]);
  for (const publicId of ids) {
    await refreshMemePayment(publicId);
  }
}

export async function createMemeShopCheckout(input: {
  userId: number;
  coin: string;
  usdCents: number;
  cart: unknown;
}) {
  const created = await createMemePayment({
    userId: input.userId,
    coin: input.coin,
    usdCents: input.usdCents,
    purpose: "shop",
    purposeRef: "cart",
  });
  if (!created.success) return created;
  const order: ShopOrderRow = {
    id: memory.nextShopId++,
    userId: input.userId,
    paymentPublicId: created.payment.publicId,
    cartJson: JSON.stringify(input.cart ?? []),
    usdCents: input.usdCents,
    status: "pending_payment",
    createdAt: new Date(),
  };
  memory.shopOrders.unshift(order);
  await withDb(async (db) => {
    await db.insert(memeCoinShopOrders).values({
      userId: order.userId,
      paymentPublicId: order.paymentPublicId,
      cartJson: order.cartJson,
      usdCents: order.usdCents,
      status: order.status,
    });
    return true;
  }, false);
  return { ...created, orderId: order.id };
}

export async function listAdminMemeOrders() {
  const dbRows = await withDb(async (db) => {
    return db.select().from(memeCoinShopOrders).orderBy(desc(memeCoinShopOrders.createdAt)).limit(100);
  }, []);
  const orders = dbRows.length > 0 ? dbRows : memory.shopOrders;
  const payments = await withDb(async (db) => {
    return db.select().from(memeCoinPayments).orderBy(desc(memeCoinPayments.createdAt)).limit(200);
  }, [] as Array<typeof memeCoinPayments.$inferSelect>);
  return {
    options: memePaymentOptions(),
    shopOrders: orders,
    payments,
    disclaimer: MEME_COIN_DISCLAIMER,
  };
}

export async function createPriceAlert(input: {
  userId: number;
  coin: string;
  direction: "above" | "below";
  targetUsd: number;
}) {
  if (!isPayableMemeCoin(input.coin)) return { success: false as const, message: "Alerts are for DOGE or TRUMP." };
  if (!Number.isFinite(input.targetUsd) || input.targetUsd <= 0) {
    return { success: false as const, message: "Target price must be positive." };
  }
  const row: AlertRow = {
    id: memory.nextAlertId++,
    userId: input.userId,
    coin: input.coin,
    direction: input.direction,
    targetUsd: input.targetUsd.toFixed(8),
    active: true,
    triggeredAt: null,
    createdAt: new Date(),
  };
  memory.alerts.unshift(row);
  await withDb(async (db) => {
    await db.insert(memeCoinPriceAlerts).values({
      userId: row.userId,
      coin: row.coin,
      direction: row.direction,
      targetUsd: row.targetUsd,
      active: true,
    });
    return true;
  }, false);
  return { success: true as const, alert: row };
}

export async function listPriceAlerts(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(memeCoinPriceAlerts).where(eq(memeCoinPriceAlerts.userId, userId));
  }, []);
  return dbRows.length > 0 ? dbRows : memory.alerts.filter((row) => row.userId === userId);
}

export async function checkPriceAlerts() {
  const doge = await getLiveMemeUsdPrice("doge");
  const trump = await getLiveMemeUsdPrice("trump");
  const prices = { doge, trump };
  const dbRows = await withDb(async (db) => db.select().from(memeCoinPriceAlerts), []);
  const alerts = dbRows.length > 0 ? dbRows : memory.alerts;
  for (const alert of alerts) {
    if (!alert.active) continue;
    const coin = alert.coin as PayableMemeCoinId;
    const price = prices[coin];
    if (price == null) continue;
    const target = Number(alert.targetUsd);
    const hit = alert.direction === "above" ? price >= target : price <= target;
    if (!hit) continue;
    alert.active = false;
    alert.triggeredAt = new Date();
    await withDb(async (db) => {
      await db.update(memeCoinPriceAlerts).set({ active: false, triggeredAt: alert.triggeredAt }).where(eq(memeCoinPriceAlerts.id, alert.id));
      return true;
    }, false);
    await pushNotification({
      userId: alert.userId,
      kind: "priceAlert",
      title: `${coin.toUpperCase()} price alert`,
      body: `${coin.toUpperCase()} is ${price.toFixed(4)} USD, ${alert.direction} your ${target} target. Informational only, not investment advice.`,
      href: `/coins/${coin}`,
    });
    const user = await getUserById(alert.userId);
    if (user?.email) {
      await sendAuthEmail({
        to: user.email,
        subject: `${coin.toUpperCase()} price alert`,
        text: `${coin.toUpperCase()} is ${price} USD, ${alert.direction} your ${target} target. This is a volatility notice, not investment advice.`,
      });
    }
  }
}

export async function memeTipLeaderboard() {
  const paid = memory.payments.filter((row) => row.purpose === "tip" && paymentFulfillsOrder(row.status));
  const scores = new Map<number, number>();
  for (const row of paid) {
    scores.set(row.userId, (scores.get(row.userId) ?? 0) + row.usdCents);
  }
  for (const tip of memory.tipLedger) {
    if (!paid.some((row) => row.publicId === tip.paymentPublicId)) {
      scores.set(tip.senderId, (scores.get(tip.senderId) ?? 0) + tip.usdCents);
    }
  }
  return [...scores.entries()]
    .map(([userId, usdCents]) => ({ userId, usdCents }))
    .sort((a, b) => b.usdCents - a.usdCents || a.userId - b.userId)
    .slice(0, 25);
}

export function applyObservedPaymentForTest(publicId: string, observed: ObservedPayment, now = Date.now()) {
  const row = memory.payments.find((item) => item.publicId === publicId);
  if (!row) return null;
  row.receivedAmount = String(observed.amount);
  row.confirmations = observed.confirmations;
  row.txId = observed.txId;
  row.status = classifyMemePayment({
    quotedAmount: Number(row.quotedAmount),
    receivedAmount: observed.amount,
    confirmations: observed.confirmations,
    requiredConfirmations: requiredConfirmations(row.coin),
    expiresAt: row.expiresAt.getTime(),
    now,
  });
  return row;
}
