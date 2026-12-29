import { and, desc, eq } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  charityDateRaffleEntries,
  charityDateRaffles,
  creatorStudioSettings,
  creatorVipMemberships,
  datingSuperGifts,
  economyCreatorEarnings,
  flashDropOrders,
  flashDrops,
  goodDeedCompletions,
  groupBuyMembers,
  groupBuys,
  hopeAiModeEvents,
  translationCache,
  universalTips,
  wishlistGiftOrders,
} from "../drizzle/schema-extended";
import {
  FLASH_DROP_DISCLAIMER,
  FLASH_DROP_SEEDS,
  GROUP_BUY_SEEDS,
  catalogProduct,
  flashDropQuote,
  groupBuyQuote,
  isFlashDropLive,
  makeInviteCode,
  remainingMs,
} from "@shared/sprint83-flash-drops";
import {
  TRANSLATE_DISCLAIMER,
  TRANSLATE_LOCALES,
  deterministicTranslateFallback,
  hashTranslationContent,
  normalizeTranslateLocale,
  translationCacheKey,
  type TranslateLocale,
} from "@shared/sprint83-translation";
import {
  CREATOR_STUDIO_DISCLAIMER,
  DEFAULT_CREATOR_STUDIO_SETTINGS,
  aggregateCreatorLedger,
  creatorLedgerCsv,
  tipGoalProgress,
  type CreatorLedgerRow,
  type CreatorStudioSettings,
} from "@shared/creator-studio";
import {
  HOPE_MODE_DISCLAIMER,
  hopeModeFallback,
  resolveHopeAssistantMode,
  splitHopeAiCharity,
  type HopeAssistantMode,
} from "@shared/hope-ai-modes";
import { isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { isAllowedOrigin, isLocalHostname } from "./_core/canonical-origin";
import { creditSky444t, debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { invokeLLM } from "./_core/llm";

type FlashDropRow = {
  id: number;
  slug: string;
  sku: string;
  title: string;
  blurb: string;
  stockTotal: number;
  stockRemaining: number;
  priceCents: number;
  sky444tPrice: number;
  charityCauseId: string | null;
  charityAllocationBps: number;
  startsAt: Date;
  endsAt: Date;
  status: string;
  createdAt: Date;
};

type FlashOrderRow = {
  id: number;
  dropId: number;
  userId: number;
  paymentMethod: string;
  amountSky444t: number;
  amountCents: number;
  stripeSessionId: string | null;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: Date;
};

type GroupBuyRow = {
  id: number;
  inviteCode: string;
  sku: string;
  title: string;
  hostUserId: number | null;
  status: string;
  expiresAt: Date | null;
  createdAt: Date;
};

type GroupMemberRow = {
  id: number;
  groupBuyId: number;
  userId: number;
  checkedOut: boolean;
  paidSky444t: number;
  createdAt: Date;
};

type CacheRow = {
  contentHash: string;
  targetLanguage: string;
  sourceLanguage: string;
  originalText: string;
  translatedText: string;
  provider: string;
  createdAt: Date;
};

const memory = {
  seeded: false,
  nextDropId: 1,
  nextOrderId: 1,
  nextGroupId: 1,
  nextMemberId: 1,
  drops: [] as FlashDropRow[],
  orders: [] as FlashOrderRow[],
  groups: [] as GroupBuyRow[],
  members: [] as GroupMemberRow[],
  cache: new Map<string, CacheRow>(),
  settings: new Map<number, CreatorStudioSettings>(),
  modeEvents: [] as Array<{ userId: number | null; assistantMode: string; billedUsd: number; charityUsd: number; charitySky444t: number; fallback: boolean; createdAt: Date }>,
  ledger: [] as CreatorLedgerRow[],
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
    ?? (result as { insertId?: number })?.insertId
    ?? 0);
}

function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!key || key.startsWith("sk_live_")) return null;
  return new Stripe(key, { apiVersion: "2026-05-27.dahlia" as any });
}

function safeCheckoutOrigin(origin?: string) {
  const fallback = (process.env.CANONICAL_ORIGIN || process.env.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, "");
  if (!origin) return fallback;
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return fallback;
    if (isAllowedOrigin(url.origin) || isLocalHostname(url.hostname)) return url.origin;
  } catch {
    return fallback;
  }
  return fallback;
}

function llmConfigured() {
  return Boolean((process.env.BUILT_IN_FORGE_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || "").trim());
}

export async function seedSprint83Catalog() {
  if (memory.seeded && memory.drops.length > 0 && memory.groups.length > 0) return;
  const now = Date.now();
  if (memory.drops.length === 0) {
    memory.drops = FLASH_DROP_SEEDS.map((seed, index) => {
      const product = catalogProduct(seed.sku);
      const quote = flashDropQuote(seed.sku, product?.priceCents);
      return {
        id: index + 1,
        slug: seed.slug,
        sku: seed.sku,
        title: seed.title,
        blurb: seed.blurb,
        stockTotal: seed.stockTotal,
        stockRemaining: seed.stockTotal,
        priceCents: quote.priceCents,
        sky444tPrice: quote.sky444t,
        charityCauseId: seed.charityCauseId,
        charityAllocationBps: seed.charityAllocationBps,
        startsAt: new Date(now - 60 * 60 * 1000),
        endsAt: new Date(now + seed.durationHours * 60 * 60 * 1000),
        status: "live",
        createdAt: new Date(now),
      };
    });
    memory.nextDropId = memory.drops.length + 1;
  }
  if (memory.groups.length === 0) {
    memory.groups = GROUP_BUY_SEEDS.map((seed, index) => ({
      id: index + 1,
      inviteCode: makeInviteCode(`${seed.sku}${index + 1}`),
      sku: seed.sku,
      title: seed.title,
      hostUserId: null,
      status: "open",
      expiresAt: new Date(now + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(now),
    }));
    memory.nextGroupId = memory.groups.length + 1;
  }
  memory.seeded = true;

  await withDb(async (db) => {
    for (const drop of memory.drops) {
      await db.insert(flashDrops).values({
        slug: drop.slug,
        sku: drop.sku,
        title: drop.title,
        blurb: drop.blurb,
        stockTotal: drop.stockTotal,
        stockRemaining: drop.stockRemaining,
        priceCents: drop.priceCents,
        sky444tPrice: drop.sky444tPrice,
        charityCauseId: drop.charityCauseId,
        charityAllocationBps: drop.charityAllocationBps,
        startsAt: drop.startsAt,
        endsAt: drop.endsAt,
        status: drop.status,
      }).onDuplicateKeyUpdate({ set: { title: drop.title } });
    }
    for (const group of memory.groups) {
      await db.insert(groupBuys).values({
        inviteCode: group.inviteCode,
        sku: group.sku,
        title: group.title,
        hostUserId: group.hostUserId,
        status: group.status,
        expiresAt: group.expiresAt,
      }).onDuplicateKeyUpdate({ set: { title: group.title } });
    }
    return true;
  }, false);
}

async function loadDrops(): Promise<FlashDropRow[]> {
  await seedSprint83Catalog();
  const dbRows = await withDb(async (db) => db.select().from(flashDrops).orderBy(desc(flashDrops.endsAt)), [] as FlashDropRow[]);
  return dbRows.length > 0 ? dbRows : memory.drops;
}

async function loadGroups(): Promise<GroupBuyRow[]> {
  await seedSprint83Catalog();
  const dbRows = await withDb(async (db) => db.select().from(groupBuys).orderBy(desc(groupBuys.createdAt)), [] as GroupBuyRow[]);
  return dbRows.length > 0 ? dbRows : memory.groups;
}

async function membersFor(groupBuyId: number): Promise<GroupMemberRow[]> {
  const dbRows = await withDb(async (db) => db.select().from(groupBuyMembers).where(eq(groupBuyMembers.groupBuyId, groupBuyId)), [] as GroupMemberRow[]);
  if (dbRows.length > 0) return dbRows;
  return memory.members.filter((row) => row.groupBuyId === groupBuyId);
}

function decorateDrop(drop: FlashDropRow, now = Date.now()) {
  const live = isFlashDropLive(drop, now);
  return {
    ...drop,
    live,
    remainingMs: remainingMs(drop.endsAt, now),
    soldOut: drop.stockRemaining <= 0,
    expired: remainingMs(drop.endsAt, now) <= 0,
    product: catalogProduct(drop.sku),
  };
}

async function decorateGroup(group: GroupBuyRow, userId?: number | null) {
  const members = await membersFor(group.id);
  const quote = groupBuyQuote(group.sku, members.length);
  return {
    ...group,
    buyerCount: members.length,
    joined: Boolean(userId && members.some((member) => member.userId === userId)),
    checkedOut: Boolean(userId && members.some((member) => member.userId === userId && member.checkedOut)),
    quote,
    sharePath: `/shop?group=${group.inviteCode}`,
    members: members.map((member) => ({ userId: member.userId, checkedOut: member.checkedOut })),
  };
}

export async function listFlashDrops() {
  const drops = await loadDrops();
  return {
    drops: drops.map((drop) => decorateDrop(drop)),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    disclaimer: FLASH_DROP_DISCLAIMER,
  };
}

export async function checkoutFlashDrop(input: {
  userId: number;
  dropId: number;
  paymentMethod: "sky444t" | "stripe";
  origin?: string;
}) {
  const drops = await loadDrops();
  const drop = drops.find((row) => row.id === input.dropId) ?? memory.drops.find((row) => row.id === input.dropId);
  if (!drop) return { success: false as const, message: "Unknown flash drop." };
  if (!isFlashDropLive(drop)) return { success: false as const, message: "This flash drop is closed or sold out." };

  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Flash-drop checkout is fail-closed while ENABLE_FINANCIAL_FEATURES is false. No funds were moved." };
  }

  if (input.paymentMethod === "sky444t") {
    const debit = await debitSky444t(input.userId, drop.sky444tPrice, "flashDropCheckout", drop.slug);
    if (!debit.success) return debit;
  }

  let stripeSessionId: string | null = null;
  let checkoutUrl: string | null = null;
  let paymentStatus = "paid";
  if (input.paymentMethod === "stripe") {
    const stripe = stripeClient();
    if (!stripe) {
      return { success: false as const, message: "Stripe test checkout is unavailable because STRIPE_SECRET_KEY is unset. No charge was created." };
    }
    const origin = safeCheckoutOrigin(input.origin);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${origin}/shop?flash=success`,
      cancel_url: `${origin}/shop?flash=cancel`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: drop.priceCents,
          product_data: { name: drop.title },
        },
      }],
      metadata: { userId: String(input.userId), dropId: String(drop.id), kind: "flash-drop" },
    });
    stripeSessionId = session.id;
    checkoutUrl = session.url;
    paymentStatus = "pending_stripe";
  }

  drop.stockRemaining = Math.max(0, drop.stockRemaining - 1);
  const order: FlashOrderRow = {
    id: memory.nextOrderId++,
    dropId: drop.id,
    userId: input.userId,
    paymentMethod: input.paymentMethod,
    amountSky444t: input.paymentMethod === "sky444t" ? drop.sky444tPrice : 0,
    amountCents: drop.priceCents,
    stripeSessionId,
    paymentStatus,
    fulfillmentStatus: "pending",
    createdAt: new Date(),
  };
  memory.orders.unshift(order);
  const memDrop = memory.drops.find((row) => row.id === drop.id);
  if (memDrop) memDrop.stockRemaining = drop.stockRemaining;

  await withDb(async (db) => {
    await db.update(flashDrops).set({ stockRemaining: drop.stockRemaining }).where(eq(flashDrops.id, drop.id));
    const inserted = await db.insert(flashDropOrders).values({
      dropId: order.dropId,
      userId: order.userId,
      paymentMethod: order.paymentMethod,
      amountSky444t: order.amountSky444t,
      amountCents: order.amountCents,
      stripeSessionId: order.stripeSessionId,
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
    });
    const id = insertId(inserted);
    if (id) order.id = id;
    return true;
  }, false);

  return {
    success: true as const,
    order,
    checkoutUrl,
    remainingStock: drop.stockRemaining,
    balance: await getUserSky444tBalance(input.userId),
    message: input.paymentMethod === "stripe"
      ? "Stripe test checkout session created. Admin fulfillment starts after payment confirmation."
      : "Flash drop reserved with sandbox SKY444T. Order routed to /admin fulfillment.",
  };
}

export async function listGroupBuys(userId?: number | null) {
  const groups = await loadGroups();
  return {
    groups: await Promise.all(groups.map((group) => decorateGroup(group, userId))),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    disclaimer: FLASH_DROP_DISCLAIMER,
  };
}

export async function getGroupBuyByInvite(inviteCode: string, userId?: number | null) {
  const groups = await loadGroups();
  const group = groups.find((row) => row.inviteCode === inviteCode.toUpperCase())
    ?? memory.groups.find((row) => row.inviteCode === inviteCode.toUpperCase());
  if (!group) return null;
  return decorateGroup(group, userId);
}

export async function joinGroupBuy(userId: number, groupBuyId: number) {
  const groups = await loadGroups();
  const group = groups.find((row) => row.id === groupBuyId) ?? memory.groups.find((row) => row.id === groupBuyId);
  if (!group || group.status !== "open") return { success: false as const, message: "This group-buy is closed." };
  const members = await membersFor(group.id);
  const existing = members.find((member) => member.userId === userId)
    ?? memory.members.find((member) => member.groupBuyId === group.id && member.userId === userId);
  if (existing) {
    return { success: true as const, alreadyJoined: true, group: await decorateGroup(group, userId) };
  }
  const row: GroupMemberRow = {
    id: memory.nextMemberId++,
    groupBuyId: group.id,
    userId,
    checkedOut: false,
    paidSky444t: 0,
    createdAt: new Date(),
  };
  memory.members.push(row);
  await withDb(async (db) => {
    await db.insert(groupBuyMembers).values({
      groupBuyId: row.groupBuyId,
      userId: row.userId,
      checkedOut: false,
      paidSky444t: 0,
    });
    return true;
  }, false);
  return { success: true as const, alreadyJoined: false, group: await decorateGroup(group, userId) };
}

export async function checkoutGroupBuy(userId: number, groupBuyId: number) {
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Group-buy SKY444T checkout is fail-closed while ENABLE_FINANCIAL_FEATURES is false. No funds were moved." };
  }
  const joined = await joinGroupBuy(userId, groupBuyId);
  if (!joined.success) return joined;
  const group = joined.group;
  if (!group.quote) return { success: false as const, message: "Unknown group-buy SKU." };
  const member = memory.members.find((row) => row.groupBuyId === groupBuyId && row.userId === userId);
  if (member?.checkedOut || group.checkedOut) {
    return { success: true as const, alreadyCheckedOut: true, group, message: "You already checked out of this group-buy." };
  }
  const debit = await debitSky444t(userId, group.quote.payableSky444t, "groupBuyCheckout", group.inviteCode);
  if (!debit.success) return debit;
  if (member) {
    member.checkedOut = true;
    member.paidSky444t = group.quote.payableSky444t;
  }
  await withDb(async (db) => {
    await db.update(groupBuyMembers).set({ checkedOut: true, paidSky444t: group.quote!.payableSky444t }).where(and(eq(groupBuyMembers.groupBuyId, groupBuyId), eq(groupBuyMembers.userId, userId)));
    return true;
  }, false);
  return {
    success: true as const,
    alreadyCheckedOut: false,
    paidSky444t: group.quote.payableSky444t,
    charityPoints: group.quote.charityPoints,
    group: await decorateGroup({ ...group, expiresAt: group.expiresAt, createdAt: group.createdAt }, userId),
    balance: await getUserSky444tBalance(userId),
    message: `Group-buy checkout recorded at ${group.quote.discountBps / 100}% off with sandbox SKY444T.`,
  };
}

export async function listAdminFlashDropOrders() {
  const dbRows = await withDb(async (db) => db.select().from(flashDropOrders).orderBy(desc(flashDropOrders.createdAt)).limit(200), [] as FlashOrderRow[]);
  const orders = dbRows.length > 0 ? dbRows : memory.orders;
  return { orders, disclaimer: FLASH_DROP_DISCLAIMER };
}

export async function updateFlashDropFulfillment(orderId: number, status: "pending" | "packed" | "shipped" | "delivered") {
  const order = memory.orders.find((row) => row.id === orderId);
  if (order) order.fulfillmentStatus = status;
  await withDb(async (db) => {
    await db.update(flashDropOrders).set({ fulfillmentStatus: status }).where(eq(flashDropOrders.id, orderId));
    return true;
  }, false);
  return { success: true as const, orderId, fulfillmentStatus: status };
}

export async function translateTextCached(input: {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
}) {
  const target = normalizeTranslateLocale(input.targetLanguage);
  if (!target) {
    return { success: false as const, message: "Unsupported target language. Use en, es, fr, ja, ko, pt, de, or ar." };
  }
  const text = input.text.trim();
  if (!text) return { success: false as const, message: "Text is required." };
  const contentHash = await hashTranslationContent(text);
  const key = translationCacheKey(contentHash, target);
  const memoryHit = memory.cache.get(key);
  if (memoryHit) {
    return {
      success: true as const,
      original: text,
      translated: memoryHit.translatedText,
      sourceLanguage: memoryHit.sourceLanguage,
      targetLanguage: target,
      fromCache: true,
      provider: memoryHit.provider,
      contentHash,
      disclaimer: TRANSLATE_DISCLAIMER,
    };
  }
  const dbHit = await withDb(async (db) => {
    const rows = await db.select().from(translationCache).where(eq(translationCache.contentHash, contentHash));
    return rows.find((row) => row.targetLanguage === target) ?? null;
  }, null);
  if (dbHit) {
    memory.cache.set(key, {
      contentHash,
      targetLanguage: target,
      sourceLanguage: dbHit.sourceLanguage,
      originalText: dbHit.originalText,
      translatedText: dbHit.translatedText,
      provider: dbHit.provider,
      createdAt: dbHit.createdAt,
    });
    return {
      success: true as const,
      original: text,
      translated: dbHit.translatedText,
      sourceLanguage: dbHit.sourceLanguage,
      targetLanguage: target,
      fromCache: true,
      provider: dbHit.provider,
      contentHash,
      disclaimer: TRANSLATE_DISCLAIMER,
    };
  }

  let translated = deterministicTranslateFallback(text, target);
  let provider = "fallback";
  if (llmConfigured() && process.env.NODE_ENV !== "test") {
    try {
      const response = await invokeLLM({
        messages: [
          { role: "system", content: `Translate the user text into ${target}. Return only the translation.` },
          { role: "user", content: text },
        ],
      });
      const content = response.choices[0]?.message?.content;
      if (typeof content === "string" && content.trim()) {
        translated = content.trim();
        provider = "llm";
      }
    } catch {
      translated = deterministicTranslateFallback(text, target);
      provider = "fallback";
      const { recordLlmFallback } = await import("./_core/llm-stats");
      recordLlmFallback();
    }
  } else if (!llmConfigured()) {
    const { recordLlmFallback } = await import("./_core/llm-stats");
    recordLlmFallback();
  }

  const row: CacheRow = {
    contentHash,
    targetLanguage: target,
    sourceLanguage: input.sourceLanguage || "auto",
    originalText: text.slice(0, 5000),
    translatedText: translated.slice(0, 5000),
    provider,
    createdAt: new Date(),
  };
  memory.cache.set(key, row);
  await withDb(async (db) => {
    await db.insert(translationCache).values(row).onDuplicateKeyUpdate({ set: { translatedText: row.translatedText, provider: row.provider } });
    return true;
  }, false);

  return {
    success: true as const,
    original: text,
    translated,
    sourceLanguage: row.sourceLanguage,
    targetLanguage: target,
    fromCache: false,
    provider,
    contentHash,
    locales: TRANSLATE_LOCALES,
    disclaimer: TRANSLATE_DISCLAIMER,
  };
}

export async function recordHopeModeTurn(input: {
  userId: number | null;
  assistantMode: string;
  billedUsd: number;
  fallback: boolean;
}) {
  const mode = resolveHopeAssistantMode(input.assistantMode);
  const split = splitHopeAiCharity(input.billedUsd);
  const event = {
    userId: input.userId,
    assistantMode: mode,
    billedUsd: split.billedUsd,
    charityUsd: split.charityUsd,
    charitySky444t: split.charitySky444t,
    fallback: input.fallback,
    createdAt: new Date(),
  };
  memory.modeEvents.push(event);
  await withDb(async (db) => {
    await db.insert(hopeAiModeEvents).values({
      userId: event.userId,
      assistantMode: event.assistantMode,
      billedUsd: event.billedUsd.toFixed(10),
      charityUsd: event.charityUsd.toFixed(10),
      charitySky444t: event.charitySky444t,
      fallback: event.fallback,
    });
    return true;
  }, false);
  return { mode, split, disclaimer: HOPE_MODE_DISCLAIMER, fallbackCopy: hopeModeFallback(mode, "") };
}

async function displayName(userId: number | null | undefined) {
  if (!userId) return "supporter";
  const dbName = await withDb(async (db) => {
    const rows = await db.select({ name: users.name, username: users.username, displayName: users.displayName }).from(users).where(eq(users.id, userId)).limit(1);
    return rows[0]?.displayName || rows[0]?.name || rows[0]?.username || `user-${userId}`;
  }, `user-${userId}`);
  return dbName;
}

export async function getCreatorStudio(userId: number) {
  const rows: CreatorLedgerRow[] = [];

  const tips = await withDb(async (db) => db.select().from(universalTips).where(eq(universalTips.recipientId, userId)).orderBy(desc(universalTips.createdAt)).limit(200), []);
  for (const tip of tips) {
    const source = tip.giftBadge ? "wishlist-gifts" as const : "universal-tips" as const;
    rows.push({
      id: `tip-${tip.id}`,
      source,
      amount: tip.recipientAmount,
      charityAmount: tip.charityAmount,
      counterpartyId: tip.senderId,
      counterpartyName: await displayName(tip.senderId),
      note: tip.giftBadge ? `${tip.giftBadge} gift` : (tip.note || "Universal tip"),
      createdAt: new Date(tip.createdAt).toISOString(),
    });
  }

  const wishlistOrders = await withDb(async (db) => db.select().from(wishlistGiftOrders).where(eq(wishlistGiftOrders.recipientId, userId)).orderBy(desc(wishlistGiftOrders.createdAt)).limit(100), []);
  for (const order of wishlistOrders) {
    rows.push({
      id: `wishlist-${order.id}`,
      source: "wishlist-gifts",
      amount: order.amountSky444t,
      charityAmount: order.charityAmount,
      counterpartyId: order.buyerId,
      counterpartyName: await displayName(order.buyerId),
      note: order.title,
      createdAt: new Date(order.createdAt).toISOString(),
    });
  }

  const gifts = await withDb(async (db) => db.select().from(datingSuperGifts).where(eq(datingSuperGifts.toUserId, userId)).orderBy(desc(datingSuperGifts.createdAt)).limit(100), []);
  for (const gift of gifts) {
    rows.push({
      id: `gift-${gift.id}`,
      source: "wishlist-gifts",
      amount: gift.amount,
      charityAmount: Math.round(gift.amount * 0.05),
      counterpartyId: gift.fromUserId,
      counterpartyName: await displayName(gift.fromUserId),
      note: gift.giftBadge || "Wishlist gift",
      createdAt: new Date(gift.createdAt).toISOString(),
    });
  }

  const vip = await withDb(async (db) => db.select().from(economyCreatorEarnings).where(eq(economyCreatorEarnings.creatorId, userId)).orderBy(desc(economyCreatorEarnings.createdAt)).limit(100), []);
  for (const earning of vip) {
    rows.push({
      id: `vip-${earning.id}`,
      source: "vip-clubs",
      amount: earning.creatorAmount,
      charityAmount: earning.charityAmount,
      counterpartyId: earning.payerId,
      counterpartyName: await displayName(earning.payerId),
      note: earning.offerId,
      createdAt: new Date(earning.createdAt).toISOString(),
    });
  }

  const vipPasses = await withDb(async (db) => db.select().from(creatorVipMemberships).where(eq(creatorVipMemberships.creatorId, userId)).orderBy(desc(creatorVipMemberships.createdAt)).limit(100), []);
  for (const pass of vipPasses) {
    rows.push({
      id: `vip-pass-${pass.id}`,
      source: "vip-clubs",
      amount: pass.creatorAmount,
      charityAmount: pass.charityAmount,
      counterpartyId: pass.userId,
      counterpartyName: await displayName(pass.userId),
      note: "VIP club pass",
      createdAt: new Date(pass.createdAt).toISOString(),
    });
  }

  const hosted = await withDb(async (db) => db.select().from(charityDateRaffles).where(eq(charityDateRaffles.hostUserId, userId)), []);
  for (const raffle of hosted) {
    const entries = await withDb(async (db) => db.select().from(charityDateRaffleEntries).where(eq(charityDateRaffleEntries.raffleId, raffle.id)), []);
    for (const entry of entries) {
      rows.push({
        id: `raffle-${entry.id}`,
        source: "date-raffles",
        amount: entry.hostAmount,
        charityAmount: entry.charityAmount,
        counterpartyId: entry.userId,
        counterpartyName: await displayName(entry.userId),
        note: raffle.title,
        createdAt: new Date(entry.createdAt).toISOString(),
      });
    }
  }

  const deeds = await withDb(async (db) => db.select().from(goodDeedCompletions).where(eq(goodDeedCompletions.userId, userId)).orderBy(desc(goodDeedCompletions.createdAt)).limit(100), []);
  for (const deed of deeds) {
    rows.push({
      id: `bounty-${deed.id}`,
      source: "bounties",
      amount: deed.sky444tAwarded,
      charityAmount: 0,
      counterpartyId: null,
      counterpartyName: "Good Deed bounty",
      note: deed.note || `Bounty #${deed.bountyId}`,
      createdAt: new Date(deed.createdAt).toISOString(),
    });
  }

  const merged = [...rows, ...memory.ledger.filter((row) => row.id.startsWith(`seed-${userId}-`))]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const aggregated = aggregateCreatorLedger(merged);
  const settings = await getCreatorStudioSettings(userId);
  return {
    userId,
    settings,
    ledger: merged.slice(0, 40),
    totals: aggregated.totals,
    topSupporters: aggregated.topSupporters,
    tipGoal: tipGoalProgress(aggregated.totals.totalEarned, settings.tipGoalSky444t),
    csv: creatorLedgerCsv(merged),
    disclaimer: CREATOR_STUDIO_DISCLAIMER,
    financialSandboxEnabled: isFinancialSandboxEnabled(),
  };
}

export async function getCreatorStudioSettings(userId: number): Promise<CreatorStudioSettings> {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(creatorStudioSettings).where(eq(creatorStudioSettings.userId, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (dbRow) {
    return {
      tipGoalSky444t: dbRow.tipGoalSky444t,
      vipClubEnabled: dbRow.vipClubEnabled,
      vipClubPriceSky444t: dbRow.vipClubPriceSky444t,
      impactCardNote: dbRow.impactCardNote,
    };
  }
  return memory.settings.get(userId) ?? { ...DEFAULT_CREATOR_STUDIO_SETTINGS };
}

export async function saveCreatorStudioSettings(userId: number, patch: Partial<CreatorStudioSettings>) {
  const current = await getCreatorStudioSettings(userId);
  const next: CreatorStudioSettings = {
    tipGoalSky444t: Math.max(1, Math.min(100_000, Math.floor(patch.tipGoalSky444t ?? current.tipGoalSky444t))),
    vipClubEnabled: patch.vipClubEnabled ?? current.vipClubEnabled,
    vipClubPriceSky444t: Math.max(1, Math.min(10_000, Math.floor(patch.vipClubPriceSky444t ?? current.vipClubPriceSky444t))),
    impactCardNote: (patch.impactCardNote ?? current.impactCardNote).slice(0, 280),
  };
  memory.settings.set(userId, next);
  await withDb(async (db) => {
    await db.insert(creatorStudioSettings).values({ userId, ...next }).onDuplicateKeyUpdate({ set: next });
    return true;
  }, false);
  return next;
}

export function seedCreatorLedgerForTests(userId: number, rows: CreatorLedgerRow[]) {
  memory.ledger = memory.ledger.filter((row) => !row.id.startsWith(`seed-${userId}-`));
  memory.ledger.push(...rows.map((row, index) => ({ ...row, id: `seed-${userId}-${index}` })));
}

export async function resetSprint83MemoryForTests() {
  memory.seeded = false;
  memory.drops = [];
  memory.orders = [];
  memory.groups = [];
  memory.members = [];
  memory.cache.clear();
  memory.settings.clear();
  memory.modeEvents = [];
  memory.ledger = [];
  memory.nextDropId = 1;
  memory.nextOrderId = 1;
  memory.nextGroupId = 1;
  memory.nextMemberId = 1;
  await withDb(async (db) => {
    const drops = await db.select().from(flashDrops);
    for (const drop of drops) {
      await db.update(flashDrops).set({
        stockRemaining: drop.stockTotal,
        status: "live",
        startsAt: new Date(Date.now() - 60 * 60 * 1000),
        endsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      }).where(eq(flashDrops.id, drop.id));
    }
    await db.delete(groupBuyMembers);
    return true;
  }, false);
}

export { creditSky444t };
export type { HopeAssistantMode, TranslateLocale };
