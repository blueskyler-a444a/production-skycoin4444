import { desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import { shopWishlistItems, wishlistGiftOrders, wishlistShippingAddresses, economyRevenueLedger } from "../drizzle/schema-extended";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { sky444tShopPrice } from "@shared/sky444t-treasury";
import { SPRINT80_DISCLAIMER, WISHLIST_MAX_ITEMS, WISHLIST_PRIVACY_DISCLOSURE, splitWishlistGift } from "@shared/sprint80";
import { debitSky444t } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits } from "./universal-tips-store";

type WishlistRow = { id: number; userId: number; sku: string; createdAt: Date };
type AddressRow = {
  userId: number;
  shippingName: string;
  shippingLine1: string;
  shippingCity: string;
  shippingRegion: string;
  shippingPostal: string;
  shippingCountry: string;
  updatedAt: Date;
};
type GiftRow = {
  id: number;
  buyerId: number;
  recipientId: number;
  sku: string;
  title: string;
  amountSky444t: number;
  charityAmount: number;
  platformAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  stripeSessionId: string | null;
  shippingName: string;
  shippingLine1: string;
  shippingCity: string;
  shippingRegion: string;
  shippingPostal: string;
  shippingCountry: string;
  createdAt: Date;
  updatedAt: Date;
};

const memory = {
  nextItem: 1,
  nextGift: 1,
  items: [] as WishlistRow[],
  addresses: new Map<number, AddressRow>(),
  gifts: [] as GiftRow[],
};

function readInsertId(result: unknown) {
  if (!result) return 0;
  if (Array.isArray(result)) return Number((result[0] as { insertId?: number } | undefined)?.insertId ?? 0);
  return Number((result as { insertId?: number }).insertId ?? 0);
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

function catalogItem(sku: string) {
  return SUPER_SHOP_CATALOG.find((item) => item.sku === sku) ?? null;
}

function publicGift(row: GiftRow) {
  return {
    id: row.id,
    buyerId: row.buyerId,
    recipientId: row.recipientId,
    sku: row.sku,
    title: row.title,
    amountSky444t: row.amountSky444t,
    charityAmount: row.charityAmount,
    platformAmount: row.platformAmount,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    fulfillmentStatus: row.fulfillmentStatus,
    createdAt: row.createdAt,
    shippingPrivate: true as const,
    disclosure: WISHLIST_PRIVACY_DISCLOSURE,
  };
}

function adminGift(row: GiftRow) {
  return {
    ...publicGift(row),
    shipping: {
      name: row.shippingName,
      line1: row.shippingLine1,
      city: row.shippingCity,
      region: row.shippingRegion,
      postal: row.shippingPostal,
      country: row.shippingCountry,
    },
  };
}

export async function resetWishlistMemoryForTests() {
  memory.nextItem = 1;
  memory.nextGift = 1;
  memory.items = [];
  memory.addresses.clear();
  memory.gifts = [];
  await withDb(async (db) => {
    await db.delete(wishlistGiftOrders);
    await db.delete(shopWishlistItems);
    await db.delete(wishlistShippingAddresses);
    return true;
  }, true);
}

export async function addWishlistItem(userId: number, sku: string) {
  const product = catalogItem(sku);
  if (!product) return { success: false as const, message: "That Super Shop SKU is not in the catalog." };
  const existing = await listWishlist(userId);
  if (existing.items.some((item) => item.sku === sku)) return { success: true as const, alreadyAdded: true as const, items: existing.items };
  if (existing.items.length >= WISHLIST_MAX_ITEMS) return { success: false as const, message: "Wishlist is full." };
  const row: WishlistRow = { id: memory.nextItem++, userId, sku, createdAt: new Date() };
  memory.items.push(row);
  await withDb(async (db) => {
    await db.insert(shopWishlistItems).values({ userId, sku });
    return true;
  }, true);
  return { success: true as const, alreadyAdded: false as const, items: (await listWishlist(userId)).items };
}

export async function removeWishlistItem(userId: number, sku: string) {
  memory.items = memory.items.filter((item) => !(item.userId === userId && item.sku === sku));
  await withDb(async (db) => {
    await db.delete(shopWishlistItems).where(eq(shopWishlistItems.userId, userId));
    const remaining = memory.items.filter((item) => item.userId === userId);
    for (const item of remaining) await db.insert(shopWishlistItems).values({ userId, sku: item.sku });
    return true;
  }, true);
  return { success: true as const, items: (await listWishlist(userId)).items };
}

export async function listWishlist(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(shopWishlistItems).where(eq(shopWishlistItems.userId, userId)), [] as WishlistRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.items.filter((item) => item.userId === userId);
  const items = rows.map((row) => {
    const product = catalogItem(row.sku);
    return {
      sku: row.sku,
      title: product?.title ?? row.sku,
      glyph: product?.glyph ?? "✦",
      priceCents: product?.priceCents ?? 0,
      sky444t: product ? sky444tShopPrice(product.priceCents) : 0,
      createdAt: row.createdAt,
    };
  });
  return { items, disclosure: WISHLIST_PRIVACY_DISCLAIMER_SAFE() };
}

function WISHLIST_PRIVACY_DISCLAIMER_SAFE() {
  return WISHLIST_PRIVACY_DISCLOSURE;
}

export async function saveWishlistShipping(userId: number, input: {
  shippingName: string;
  shippingLine1: string;
  shippingCity: string;
  shippingRegion: string;
  shippingPostal: string;
  shippingCountry: string;
}) {
  const row: AddressRow = {
    userId,
    shippingName: input.shippingName.trim().slice(0, 120),
    shippingLine1: input.shippingLine1.trim().slice(0, 200),
    shippingCity: input.shippingCity.trim().slice(0, 80),
    shippingRegion: input.shippingRegion.trim().slice(0, 80),
    shippingPostal: input.shippingPostal.trim().slice(0, 32),
    shippingCountry: input.shippingCountry.trim().slice(0, 80),
    updatedAt: new Date(),
  };
  if (!row.shippingName || !row.shippingLine1 || !row.shippingCity || !row.shippingPostal || !row.shippingCountry) {
    return { success: false as const, message: "Save a complete private shipping address before receiving shop gifts." };
  }
  memory.addresses.set(userId, row);
  await withDb(async (db) => {
    await db.insert(wishlistShippingAddresses).values(row).onDuplicateKeyUpdate({
      set: {
        shippingName: row.shippingName,
        shippingLine1: row.shippingLine1,
        shippingCity: row.shippingCity,
        shippingRegion: row.shippingRegion,
        shippingPostal: row.shippingPostal,
        shippingCountry: row.shippingCountry,
      },
    });
    return true;
  }, true);
  return { success: true as const, saved: true as const };
}

async function loadAddress(userId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(wishlistShippingAddresses).where(eq(wishlistShippingAddresses.userId, userId)).limit(1);
    return row ?? null;
  }, null as AddressRow | null);
  return dbRow ?? memory.addresses.get(userId) ?? null;
}

export async function hasPrivateShipping(userId: number) {
  return Boolean(await loadAddress(userId));
}

export async function giftWishlistItem(input: {
  buyerId: number;
  recipientId: number;
  sku: string;
  paymentMethod: "sky444t" | "stripe";
  origin?: string;
}) {
  if (input.buyerId === input.recipientId) return { success: false as const, message: "You cannot spoil yourself from the shop." };
  const product = catalogItem(input.sku);
  if (!product) return { success: false as const, message: "That Super Shop SKU is not in the catalog." };
  const wishlist = await listWishlist(input.recipientId);
  if (!wishlist.items.some((item) => item.sku === input.sku)) {
    return { success: false as const, message: "That item is not on the recipient wishlist." };
  }
  const address = await loadAddress(input.recipientId);
  if (!address) return { success: false as const, message: "The recipient has not saved a private shipping address yet." };
  const amount = sky444tShopPrice(product.priceCents);
  const split = splitWishlistGift(amount);

  const row: GiftRow = {
    id: memory.nextGift++,
    buyerId: input.buyerId,
    recipientId: input.recipientId,
    sku: product.sku,
    title: product.title,
    amountSky444t: split.amount,
    charityAmount: split.charity,
    platformAmount: split.platform,
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending_payment",
    fulfillmentStatus: "pending",
    stripeSessionId: null,
    shippingName: address.shippingName,
    shippingLine1: address.shippingLine1,
    shippingCity: address.shippingCity,
    shippingRegion: address.shippingRegion,
    shippingPostal: address.shippingPostal,
    shippingCountry: address.shippingCountry,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  if (input.paymentMethod === "sky444t") {
    await ensureSocialSandboxCredits(input.buyerId);
    const debit = await debitSky444t(input.buyerId, split.amount, "wishlistGift", `${input.recipientId}:${product.sku}`);
    if (!debit.success) return debit;
    row.paymentStatus = "paid";
  } else {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return { success: false as const, message: "Stripe test checkout is fail-closed until STRIPE_SECRET_KEY is configured." };
    }
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${input.origin || "http://localhost:3000"}/marketplace?wishlistGift=success`,
      cancel_url: `${input.origin || "http://localhost:3000"}/marketplace?wishlistGift=cancel`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: product.priceCents,
          product_data: { name: `Spoil from Shop · ${product.title}` },
        },
      }],
      metadata: { kind: "wishlist-gift", recipientId: String(input.recipientId), sku: product.sku },
    });
    row.stripeSessionId = session.id;
    row.paymentStatus = "awaiting_stripe";
    memory.gifts.unshift(row);
    const insertedId = await persistGift(row, split, false);
    row.id = insertedId || row.id;
    return {
      success: true as const,
      gift: publicGift(row),
      checkoutUrl: session.url,
      stripeSessionId: row.stripeSessionId,
      disclaimer: SPRINT80_DISCLAIMER,
    };
  }

  memory.gifts.unshift(row);
  const insertedId = await persistGift(row, split, true);
  row.id = insertedId || row.id;
  return {
    success: true as const,
    gift: publicGift(row),
    checkoutUrl: null,
    stripeSessionId: row.stripeSessionId,
    disclaimer: SPRINT80_DISCLAIMER,
  };
}

async function persistGift(row: GiftRow, split: { amount: number; platform: number; charity: number }, paid: boolean) {
  return withDb(async (db) => {
    const result = await db.insert(wishlistGiftOrders).values(row);
    if (paid) {
      await db.insert(economyRevenueLedger).values({
        userId: row.buyerId,
        stream: "wishlist-gifting",
        eventType: "spoil-from-shop",
        grossAmount: split.amount,
        platformAmount: split.platform,
        charityAmount: split.charity,
        counterpartyAmount: 0,
        unit: "SKY444T",
        ref: `${row.recipientId}:${row.sku}`,
        sandbox: true,
      });
    }
    return readInsertId(result);
  }, row.id);
}

async function loadGifts() {
  const dbRows = await withDb(async (db) => db.select().from(wishlistGiftOrders).orderBy(desc(wishlistGiftOrders.createdAt)), [] as GiftRow[]);
  return dbRows.length > 0 ? dbRows : memory.gifts;
}

export async function listBuyerWishlistGifts(buyerId: number) {
  const rows = await loadGifts();
  return rows.filter((row) => row.buyerId === buyerId).map(publicGift);
}

export async function listAdminWishlistGifts() {
  const rows = await loadGifts();
  return rows.map(adminGift);
}

export async function updateWishlistFulfillment(orderId: number, status: "pending" | "ordered_from_supplier" | "shipped" | "delivered") {
  const gifts = await loadGifts();
  const row = gifts.find((item) => item.id === orderId) ?? memory.gifts.find((item) => item.id === orderId);
  if (!row) return { success: false as const, message: "Wishlist gift order was not found." };
  row.fulfillmentStatus = status;
  row.updatedAt = new Date();
  const mem = memory.gifts.find((item) => item.id === orderId);
  if (mem) {
    mem.fulfillmentStatus = status;
    mem.updatedAt = row.updatedAt;
  }
  await withDb(async (db) => {
    await db.update(wishlistGiftOrders).set({ fulfillmentStatus: status }).where(eq(wishlistGiftOrders.id, orderId));
    return true;
  }, true);
  return { success: true as const, gift: adminGift(row) };
}

export function buyerSafeGiftHasNoShipping(gift: ReturnType<typeof publicGift>) {
  return !("shipping" in gift) && gift.shippingPrivate === true;
}
