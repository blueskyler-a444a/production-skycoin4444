import { createHash, createHmac, randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { commitSkySchoolRewardOnce, skySchoolRewardIdempotencyKey } from "./sky-school-reward-atomicity";
import {
  SUPER_SHOP_CATALOG,
  charityPointsForProduct,
  filterSuperShopCatalog,
  type SuperShopProduct,
  type SuperShopSort,
} from "@shared/super-shop-catalog";
import {
  CHARITY_CAUSES,
  IMPACT_GAMES,
  isCharityCauseId,
  isLanguagePairId,
  languageTutorFallback,
  pointsFromGameScore,
  validateVideoSubmission,
  type LanguagePairId,
} from "@shared/ecosystem-impact";
import {
  CHARITY_WAGER_GAMES,
  SKY444T_REWARDS,
  SKY444T_SUPPLY_SPLIT,
  SKY444T_TOKEN,
  isFinancialSandboxEnabled,
  remainingCommunityRewards,
  remainingTokenStorePool,
  remainingTreasury,
  settleCharityWager,
  sky444tShopPrice,
  splitCharityWager,
  type CharityWagerGame,
  type Sky444tRewardReason,
} from "@shared/sky444t-treasury";
import { GAMING_DAILY_CHALLENGES, utcDayStamp } from "@shared/gaming-fairness";
import { isTokenRewardsEnabled, isTokenWagersEnabled, isWalletEnabled } from "@shared/token-features";
import {
  charityImpactEvents,
  charityWagerRounds,
  gamingImpactScores,
  languagePracticeMessages,
  sky444tLedger,
  sky444tIdempotency,
  superShopCartItems,
  superShopProducts,
  superShopSandboxOrders,
  gamingPlayerStreaks,
  gamingChallengeCompletions,
  charityWagerCommits,
} from "../drizzle/schema-extended";

type CartItem = { sku: string; quantity: number };
type ImpactEvent = { userId: number | null; source: string; sourceRef?: string; causeId: string; points: number; sandbox: boolean; createdAt: Date };
type ScoreRow = { userId: number | null; displayName: string; gameId: string; score: number; points: number; causeId: string; createdAt: Date };
type LedgerRow = { userId: number | null; amount: number; reason: string; ref?: string; createdAt: Date };
type PracticeRow = { userId: number | null; roomId: string; pairId: string; role: string; content: string; createdAt: Date };
type WagerRoundRow = {
  userId: number;
  game: string;
  wager: number;
  charityBoostBps: number;
  causeId: string;
  serverSeedHash: string;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  outcome: string;
  won: boolean;
  payout: number;
  charityPoints: number;
  createdAt: Date;
};
type StreakRow = { userId: number; currentStreak: number; bestStreak: number; lastPlayDay: string | null };
type ChallengeRow = { userId: number; challengeId: string; dayStamp: string; progress: number; completed: boolean };
type CommitRow = { userId: number; serverSeed: string; serverSeedHash: string; consumed: boolean };

const memory = {
  seeded: false,
  products: [...SUPER_SHOP_CATALOG],
  carts: new Map<number, CartItem[]>(),
  impact: [] as ImpactEvent[],
  scores: [] as ScoreRow[],
  ledger: [] as LedgerRow[],
  practice: [] as PracticeRow[],
  starterGranted: new Set<number>(),
  wagerNonce: new Map<number, number>(),
  wagerRounds: [] as WagerRoundRow[],
  streaks: new Map<number, StreakRow>(),
  challenges: [] as ChallengeRow[],
  commits: new Map<number, CommitRow>(),
};

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function fairRoll(serverSeed: string, clientSeed: string, nonce: number) {
  const hmac = createHmac("sha256", serverSeed).update(`${clientSeed}:${nonce}`).digest("hex");
  return Number.parseInt(hmac.slice(0, 8), 16);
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

async function noteEngagement(userId: number | null | undefined, action: import("@shared/engagement").EngagementAction, extras?: { charityPoints?: number; won?: boolean; quizPassed?: boolean }) {
  try {
    const engagement = await import("./engagement-store");
    await engagement.safeRecordEngagement(userId, action, extras);
  } catch {
    // Engagement tables may be unavailable before migration; core flows stay open.
  }
}

export async function seedSuperShopCatalog(): Promise<{ seeded: number; source: "database" | "memory" }> {
  memory.products = [...SUPER_SHOP_CATALOG];
  memory.seeded = true;
  return withDb(async (db) => {
    for (const product of SUPER_SHOP_CATALOG) {
      await db.insert(superShopProducts).values({
        sku: product.sku,
        title: product.title,
        description: product.description,
        category: product.category,
        priceCents: product.priceCents,
        currency: product.currency,
        vendorName: product.vendorName,
        vendorFingerprint: product.vendorFingerprint,
        pgpVerified: product.pgpVerified,
        escrowRating: String(product.escrowRating),
        trustScore: product.trustScore,
        charityCauseId: product.charityCauseId,
        charityAllocationBps: product.charityAllocationBps,
        glyph: product.glyph,
        tags: product.tags,
        stock: product.stock,
        featured: product.featured,
        status: "active",
      }).onDuplicateKeyUpdate({
        set: {
          title: product.title,
          description: product.description,
          category: product.category,
          priceCents: product.priceCents,
          vendorName: product.vendorName,
          vendorFingerprint: product.vendorFingerprint,
          pgpVerified: product.pgpVerified,
          escrowRating: String(product.escrowRating),
          trustScore: product.trustScore,
          charityCauseId: product.charityCauseId,
          charityAllocationBps: product.charityAllocationBps,
          glyph: product.glyph,
          tags: product.tags,
          stock: product.stock,
          featured: product.featured,
          status: "active",
        },
      });
    }
    return { seeded: SUPER_SHOP_CATALOG.length, source: "database" as "database" | "memory" };
  }, { seeded: SUPER_SHOP_CATALOG.length, source: "memory" as "database" | "memory" });
}

function rowToProduct(row: typeof superShopProducts.$inferSelect): SuperShopProduct {
  return {
    sku: row.sku,
    title: row.title,
    description: row.description,
    category: row.category as SuperShopProduct["category"],
    priceCents: row.priceCents,
    currency: "USD",
    vendorName: row.vendorName,
    vendorFingerprint: row.vendorFingerprint,
    pgpVerified: row.pgpVerified,
    escrowRating: Number(row.escrowRating),
    trustScore: row.trustScore,
    charityCauseId: row.charityCauseId,
    charityAllocationBps: row.charityAllocationBps,
    glyph: row.glyph,
    tags: Array.isArray(row.tags) ? row.tags : [],
    stock: row.stock,
    featured: row.featured,
  };
}

export async function listSuperShopProducts(options: { query?: string; category?: string; sort?: SuperShopSort } = {}) {
  await seedSuperShopCatalog();
  const dbProducts = await withDb(async (db) => {
    const rows = await db.select().from(superShopProducts).where(eq(superShopProducts.status, "active"));
    return rows.map(rowToProduct);
  }, [] as SuperShopProduct[]);
  const catalog = dbProducts.length > 0 ? dbProducts : memory.products;
  return filterSuperShopCatalog(catalog, options);
}

export async function getSuperShopProduct(sku: string) {
  const products = await listSuperShopProducts();
  return products.find((product) => product.sku === sku) ?? null;
}

export async function getCart(userId: number) {
  const dbCart = await withDb(async (db) => {
    const rows = await db.select().from(superShopCartItems).where(eq(superShopCartItems.userId, userId));
    return rows.map((row) => ({ sku: row.sku, quantity: row.quantity }));
  }, null as CartItem[] | null);
  const items = dbCart ?? memory.carts.get(userId) ?? [];
  const products = await listSuperShopProducts();
  const detailed = items.map((item) => {
    const product = products.find((entry) => entry.sku === item.sku);
    return product ? { ...item, product, lineSky444t: sky444tShopPrice(product.priceCents) * item.quantity } : null;
  }).filter(Boolean);
  const totalSky444t = detailed.reduce((sum, item) => sum + (item?.lineSky444t ?? 0), 0);
  return { items: detailed, totalSky444t };
}

export async function addToCart(userId: number, sku: string, quantity: number) {
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "SKY444T sandbox cart stays fail-closed while ENABLE_FINANCIAL_FEATURES is false. No funds were moved." };
  }
  const product = await getSuperShopProduct(sku);
  if (!product) return { success: false as const, message: "Unknown catalog item." };
  const qty = Math.max(1, Math.min(20, Math.floor(quantity)));
  await withDb(async (db) => {
    await db.insert(superShopCartItems).values({ userId, sku, quantity: qty }).onDuplicateKeyUpdate({
      set: { quantity: sql`${superShopCartItems.quantity} + ${qty}` },
    });
    return true;
  }, false);
  const cart = memory.carts.get(userId) ?? [];
  const existing = cart.find((item) => item.sku === sku);
  if (existing) existing.quantity += qty;
  else cart.push({ sku, quantity: qty });
  memory.carts.set(userId, cart);
  return { success: true as const, cart: await getCart(userId) };
}

export async function clearCart(userId: number) {
  await withDb(async (db) => {
    await db.delete(superShopCartItems).where(eq(superShopCartItems.userId, userId));
    return true;
  }, false);
  memory.carts.set(userId, []);
  return { success: true as const };
}

async function creditLedger(userId: number | null, amount: number, reason: string, ref?: string) {
  if (amount === 0) return;
  memory.ledger.push({ userId, amount, reason, ref, createdAt: new Date() });
  await withDb(async (db) => {
    await db.insert(sky444tLedger).values({ userId, amount, reason, ref });
    return true;
  }, false);
}

export async function creditSky444t(userId: number, amount: number, reason: string, ref?: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    return { success: false as const, message: "Credit amount must be a positive whole SKY444T value." };
  }
  await creditLedger(userId, amount, reason, ref);
  return { success: true as const, balance: await getUserSky444tBalance(userId) };
}

export async function debitSky444t(userId: number, amount: number, reason: string, ref?: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    return { success: false as const, message: "Debit amount must be a positive whole SKY444T value." };
  }
  const balance = await getUserSky444tBalance(userId);
  if (balance < amount) return { success: false as const, message: "Insufficient SKY444T test-token balance." };
  await creditLedger(userId, -amount, reason, ref);
  const next = await getUserSky444tBalance(userId);
  if (next < 0) {
    await creditLedger(userId, amount, "debitRepair", ref);
    return { success: false as const, message: "Insufficient SKY444T test-token balance." };
  }
  return { success: true as const, balance: next };
}

async function distributedSupply() {
  const dbTotal = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${sky444tLedger.amount}), 0)` }).from(sky444tLedger);
    return Number(rows[0]?.total ?? 0);
  }, Number.NaN);
  if (Number.isFinite(dbTotal)) return Math.max(0, dbTotal);
  return Math.max(0, memory.ledger.reduce((sum, row) => sum + row.amount, 0));
}

function isTokenStoreReason(reason: string) {
  return reason === "tokenStoreTopUp";
}

async function grantedFromPool(kind: "community" | "store") {
  const dbTotal = await withDb(async (db) => {
    const rows = await db.select().from(sky444tLedger);
    return rows
      .filter((row) => row.amount > 0 && (kind === "store" ? isTokenStoreReason(row.reason) : !isTokenStoreReason(row.reason)))
      .reduce((sum, row) => sum + row.amount, 0);
  }, Number.NaN);
  if (Number.isFinite(dbTotal)) return Math.max(0, dbTotal);
  return Math.max(0, memory.ledger
    .filter((row) => row.amount > 0 && (kind === "store" ? isTokenStoreReason(row.reason) : !isTokenStoreReason(row.reason)))
    .reduce((sum, row) => sum + row.amount, 0));
}

export async function getUserSky444tBalance(userId: number) {
  const dbConn = await getDb();
  if (dbConn) {
    try {
      const rows = await dbConn.select({ total: sql<number>`COALESCE(SUM(${sky444tLedger.amount}), 0)` }).from(sky444tLedger).where(eq(sky444tLedger.userId, userId));
      return Number(rows[0]?.total ?? 0);
    } catch {
      // Fall through to the in-memory ledger when the new table is not migrated yet.
    }
  }
  return memory.ledger.filter((row) => row.userId === userId).reduce((sum, row) => sum + row.amount, 0);
}

export async function getTreasurySnapshot(userId?: number | null) {
  const distributed = await distributedSupply();
  const communityGranted = await grantedFromPool("community");
  const storeSold = await grantedFromPool("store");
  const charityPool = await getImpactSummary();
  return {
    token: SKY444T_TOKEN,
    totalSupply: SKY444T_TOKEN.totalSupply,
    distributed,
    remaining: remainingTreasury(distributed),
    split: SKY444T_SUPPLY_SPLIT,
    communityRewardsGranted: communityGranted,
    communityRewardsRemaining: remainingCommunityRewards(communityGranted),
    tokenStoreSold: storeSold,
    tokenStoreRemaining: remainingTokenStorePool(storeSold),
    utilityCreditUsd: SKY444T_TOKEN.utilityCreditUsd,
    userBalance: userId ? await getUserSky444tBalance(userId) : 0,
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    charityImpactPoints: charityPool.totalPoints,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function awardSky444t(userId: number, reason: Sky444tRewardReason, ref?: string) {
  const amount = SKY444T_REWARDS[reason];
  const communityGranted = await grantedFromPool("community");
  if (remainingCommunityRewards(communityGranted) < amount) {
    return { success: false as const, message: "Community rewards pool is exhausted.", amount: 0 };
  }
  await creditLedger(userId, amount, reason, ref);
  return { success: true as const, amount, balance: await getUserSky444tBalance(userId), token: SKY444T_TOKEN.symbol };
}

export async function adjustUserSky444tBalance(userId: number, delta: number, reason: string, ref?: string) {
  if (!Number.isInteger(userId) || userId < 1) {
    return { success: false as const, message: "A valid user id is required.", balance: 0 };
  }
  if (!Number.isInteger(delta) || delta === 0) {
    return { success: false as const, message: "Balance adjustment must be a non-zero whole SKY444T amount.", balance: await getUserSky444tBalance(userId) };
  }
  const cleanedReason = reason.trim().slice(0, 120) || "adminAdjust";
  if (delta < 0) {
    const balance = await getUserSky444tBalance(userId);
    if (balance < Math.abs(delta)) {
      return { success: false as const, message: "Insufficient SKY444T test-token balance.", balance };
    }
  }
  await creditLedger(userId, delta, cleanedReason, ref);
  return { success: true as const, delta, balance: await getUserSky444tBalance(userId), token: SKY444T_TOKEN.symbol };
}

export async function creditSandboxAmount(userId: number, amount: number, reason: string, ref?: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    return { success: false as const, message: "Sandbox credit must be a positive whole SKY444T amount.", amount: 0 };
  }
  if (isTokenStoreReason(reason)) {
    const sold = await grantedFromPool("store");
    if (remainingTokenStorePool(sold) < amount) {
      return { success: false as const, message: "Token-store utility pool is exhausted.", amount: 0 };
    }
  } else {
    const communityGranted = await grantedFromPool("community");
    if (remainingCommunityRewards(communityGranted) < amount) {
      return { success: false as const, message: "Community rewards pool is exhausted.", amount: 0 };
    }
  }
  await creditLedger(userId, amount, reason, ref);
  return { success: true as const, amount, balance: await getUserSky444tBalance(userId), token: SKY444T_TOKEN.symbol };
}

export async function awardSky444tOnce(userId: number, reason: Sky444tRewardReason, ref: string) {
  const db = await getDb();
  if (!db) {
    return { success: false as const, message: "Durable reward storage is unavailable.", amount: 0, alreadyAwarded: false };
  }

  const amount = SKY444T_REWARDS[reason];
  const communityGranted = await grantedFromPool("community");
  if (remainingCommunityRewards(communityGranted) < amount) {
    return { success: false as const, message: "Community rewards pool is exhausted.", amount: 0, alreadyAwarded: false };
  }

  const idempotencyKey = skySchoolRewardIdempotencyKey(reason, ref);
  const outcome = await commitSkySchoolRewardOnce({
    transaction: async (work) => db.transaction(async (tx) => work({
      reserve: async () => {
        await tx.insert(sky444tIdempotency).values({
          userId,
          idempotencyKey,
          action: "academyReward",
          resultJson: JSON.stringify({ reason, ref, amount }),
        });
      },
      credit: async () => {
        await tx.insert(sky444tLedger).values({ userId, amount, reason, ref });
      },
    })),
  });

  if (outcome.alreadyAwarded) {
    return { success: true as const, amount: 0, alreadyAwarded: true, balance: await getUserSky444tBalance(userId), token: SKY444T_TOKEN.symbol };
  }
  memory.ledger.push({ userId, amount, reason, ref, createdAt: new Date() });
  return { success: true as const, amount, alreadyAwarded: false, balance: await getUserSky444tBalance(userId), token: SKY444T_TOKEN.symbol };
}

export async function grantSandboxStarter(userId: number) {
  if (!isWalletEnabled() && !isFinancialSandboxEnabled()) {
    return { success: false as const, message: "SKY444T sandbox grants stay fail-closed while financial features are disabled." };
  }
  const { assertFaucetOpen } = await import("./trust-store");
  try {
    await assertFaucetOpen();
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Sandbox faucet is paused." };
  }
  if (memory.starterGranted.has(userId)) {
    return { success: true as const, amount: 0, balance: await getUserSky444tBalance(userId), alreadyGranted: true };
  }
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(sky444tLedger).where(and(eq(sky444tLedger.userId, userId), eq(sky444tLedger.reason, "sandboxStarterGrant"))).limit(1);
    return rows.length > 0;
  }, false);
  if (existing) {
    memory.starterGranted.add(userId);
    return { success: true as const, amount: 0, balance: await getUserSky444tBalance(userId), alreadyGranted: true };
  }
  memory.starterGranted.add(userId);
  const awarded = await awardSky444t(userId, "sandboxStarterGrant", "starter");
  return { ...awarded, alreadyGranted: false };
}

async function recordImpact(event: ImpactEvent) {
  memory.impact.push(event);
  await withDb(async (db) => {
    await db.insert(charityImpactEvents).values(event);
    return true;
  }, false);
}

export async function recordCharityImpact(event: {
  userId: number | null;
  source: string;
  sourceRef?: string;
  causeId?: string;
  points: number;
}) {
  if (!Number.isInteger(event.points) || event.points < 1) return;
  await recordImpact({
    userId: event.userId,
    source: event.source,
    sourceRef: event.sourceRef,
    causeId: event.causeId && isCharityCauseId(event.causeId) ? event.causeId : CHARITY_CAUSES[0].id,
    points: event.points,
    sandbox: true,
    createdAt: new Date(),
  });
}

export async function recordArcadeCharityImpact(userId: number, points: number, sourceRef: string) {
  if (!Number.isInteger(points) || points < 1) return;
  await recordImpact({
    userId,
    source: "wager",
    sourceRef,
    causeId: CHARITY_CAUSES[0].id,
    points,
    sandbox: true,
    createdAt: new Date(),
  });
}

export async function checkoutSandboxCart(userId: number) {
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "SKY444T sandbox checkout is fail-closed while ENABLE_FINANCIAL_FEATURES is false. No funds were moved." };
  }
  const cart = await getCart(userId);
  if (cart.items.length === 0) return { success: false as const, message: "Cart is empty." };
  let payableSky444t = cart.totalSky444t;
  try {
    const habit = await import("./habit-loops-store");
    const discountBps = await habit.getShopDiscountBps(userId);
    if (discountBps > 0) payableSky444t = Math.max(1, Math.round(cart.totalSky444t * (10_000 - discountBps) / 10_000));
  } catch {
    payableSky444t = cart.totalSky444t;
  }
  const balance = await getUserSky444tBalance(userId);
  if (balance < payableSky444t) return { success: false as const, message: "Insufficient SKY444T test-token balance." };

  let charityPoints = 0;
  for (const item of cart.items) {
    if (!item) continue;
    const points = charityPointsForProduct(item.product, item.quantity);
    if (points > 0 && item.product.charityCauseId) {
      charityPoints += points;
      await recordImpact({
        userId,
        source: "shop",
        sourceRef: item.product.sku,
        causeId: item.product.charityCauseId,
        points,
        sandbox: true,
        createdAt: new Date(),
      });
    }
  }

  await creditLedger(userId, -payableSky444t, "shopCheckout", "sandbox");
  await withDb(async (db) => {
    await db.insert(superShopSandboxOrders).values({
      userId,
      items: cart.items,
      totalSky444t: cart.totalSky444t,
      charityPoints,
      status: "sandbox_recorded",
    });
    return true;
  }, false);
  await clearCart(userId);
  try {
    const economy = await import("./economy-profitability-store");
    await economy.recordMarketplaceSettlement({ userId, grossSky444t: cart.totalSky444t, ref: "sandbox" });
  } catch {
    // Economy ledger tables may be unavailable before migration; checkout still records the sandbox order.
  }
  await noteEngagement(userId, "marketplaceShop", { charityPoints });
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(async () => {
      await growth.maybeQualifyReferral(userId, "superShop");
      await growth.notifyShopOrder(userId, cart.totalSky444t);
      await growth.noteCharityContribution(userId, charityPoints, "shop");
      const platformTake = Math.max(1, Math.floor(cart.totalSky444t * 0.05));
      await growth.payAffiliateCommission({
        spenderUserId: userId,
        spendSky444t: cart.totalSky444t,
        kind: "superShop",
        ref: `shop:${userId}:${Date.now()}`,
        platformTake,
      });
    });
  } catch {
    // Growth hooks stay best-effort after sandbox checkout.
  }
  try {
    const habit = await import("./habit-loops-store");
    if (charityPoints > 0) await habit.noteExternalCharity(userId, charityPoints, "shop", `shop:${userId}:${Date.now()}`);
  } catch {
    // Boss-goal tables may lag a migration.
  }
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteShopOrder(userId, `checkout:${userId}:${Date.now()}`, cart.totalSky444t);
  } catch {
    // Impact Points stay best-effort after sandbox checkout.
  }
  try {
    const karma = await import("./good-karma-store");
    await karma.noteEligibleCharityAction(userId, "shop-checkout", cart.totalSky444t, "sandbox");
  } catch {
    // Karma tables may be unavailable before the Sprint 77 migration.
  }
  return {
    success: true as const,
    totalSky444t: cart.totalSky444t,
    charityPoints,
    split: (await import("./economy-profitability-store")).previewShopSplit(cart.items[0]?.product.priceCents ?? 0),
    balance: await getUserSky444tBalance(userId),
    message: "Sandbox checkout recorded with $0-value SKY444T test tokens. No fiat payment was processed.",
    xpAwarded: 15,
  };
}

export async function recordGameScore(input: { userId: number | null; displayName?: string; gameId: string; score: number; causeId: string }) {
  if (!isCharityCauseId(input.causeId)) return { success: false as const, message: "Unknown charity cause." };
  const points = pointsFromGameScore(input.gameId, input.score);
  const row: ScoreRow = {
    userId: input.userId,
    displayName: input.displayName || (input.userId ? `player-${input.userId}` : "guest"),
    gameId: input.gameId,
    score: input.score,
    points,
    causeId: input.causeId,
    createdAt: new Date(),
  };
  memory.scores.push(row);
  await withDb(async (db) => {
    await db.insert(gamingImpactScores).values(row);
    return true;
  }, false);
  if (points > 0) {
    await recordImpact({ userId: input.userId, source: "gaming", sourceRef: input.gameId, causeId: input.causeId, points, sandbox: true, createdAt: new Date() });
  }
  let reward = 0;
  if (input.userId && points > 0) {
    const awarded = await awardSky444t(input.userId, "gamingMilestone", input.gameId);
    reward = awarded.success ? awarded.amount : 0;
    try {
      const { awardEarnSource } = await import("./token-ledger");
      await awardEarnSource(input.userId, "gameWin", input.gameId);
    } catch {
      // Game scores stay recorded if earn-source tables lag.
    }
    await recordGamingActivity(input.userId, input.gameId, input.score);
    await noteEngagement(input.userId, "gamingPlay", { charityPoints: points });
    try {
      const sprint82 = await import("./sprint82-store");
      await sprint82.noteSquadActivity(input.userId, "game", `game:${input.userId}:${input.gameId}:${Date.now()}`, Math.max(1, points));
    } catch {
      // Squad turf tables may lag a migration.
    }
  }
  return { success: true as const, points, reward, token: SKY444T_TOKEN.symbol };
}

export async function getGameLeaderboard(gameId?: string) {
  const dbRows = await withDb(async (db) => {
    const rows = gameId
      ? await db.select().from(gamingImpactScores).where(eq(gamingImpactScores.gameId, gameId)).orderBy(desc(gamingImpactScores.score)).limit(20)
      : await db.select().from(gamingImpactScores).orderBy(desc(gamingImpactScores.score)).limit(20);
    return rows.map((row) => ({
      displayName: row.displayName || "player",
      gameId: row.gameId,
      score: row.score,
      points: row.points,
      causeId: row.causeId,
    }));
  }, [] as Array<{ displayName: string; gameId: string; score: number; points: number; causeId: string }>);
  if (dbRows.length > 0) return dbRows;
  return [...memory.scores]
    .filter((row) => !gameId || row.gameId === gameId)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((row) => ({ displayName: row.displayName, gameId: row.gameId, score: row.score, points: row.points, causeId: row.causeId }));
}

export async function allocateImpact(userId: number, causeId: string, points: number) {
  if (!isCharityCauseId(causeId)) return { success: false as const, message: "Unknown charity cause." };
  if (points < 1) return { success: false as const, message: "Allocate at least 1 impact point." };
  await recordImpact({ userId, source: "allocation", causeId, points, sandbox: true, createdAt: new Date() });
  return { success: true as const };
}

export async function getImpactSummary() {
  const dbEvents = await withDb(async (db) => db.select().from(charityImpactEvents), [] as Array<typeof charityImpactEvents.$inferSelect>);
  const events = dbEvents.length > 0
    ? dbEvents.map((row) => ({ source: row.source, causeId: row.causeId, points: row.points, sandbox: row.sandbox }))
    : memory.impact;
  const byCause = CHARITY_CAUSES.map((cause) => {
    const points = events.filter((event) => event.causeId === cause.id).reduce((sum, event) => sum + event.points, 0);
    return { ...cause, points, progress: Math.min(100, Math.round((points / cause.goalPoints) * 100)) };
  });
  const bySource = ["gaming", "shop", "wager", "allocation", "zap"].map((source) => ({
    source,
    points: events.filter((event) => event.source === source).reduce((sum, event) => sum + event.points, 0),
  }));
  const scoreRows = await withDb(async (db) => db.select().from(gamingImpactScores), [] as Array<typeof gamingImpactScores.$inferSelect>);
  const scores = scoreRows.length > 0
    ? scoreRows.map((row) => ({ gameId: row.gameId, causeId: row.causeId, points: row.points, score: row.score }))
    : memory.scores.map((row) => ({ gameId: row.gameId, causeId: row.causeId, points: row.points, score: row.score }));
  const byGame = IMPACT_GAMES.map((game) => {
    const rows = scores.filter((row) => row.gameId === game.id);
    const causes = CHARITY_CAUSES.map((cause) => ({
      causeId: cause.id,
      name: cause.name,
      points: rows.filter((row) => row.causeId === cause.id).reduce((sum, row) => sum + row.points, 0),
    }));
    return {
      gameId: game.id,
      title: game.title,
      plays: rows.length,
      points: rows.reduce((sum, row) => sum + row.points, 0),
      bestScore: rows.reduce((best, row) => Math.max(best, row.score), 0),
      causes,
    };
  });
  return {
    sandbox: true,
    liveAuditedDisbursements: 0,
    note: "Sandbox Charity Impact Points are not live audited disbursements. Donation processing remains fail-closed.",
    totalPoints: events.reduce((sum, event) => sum + event.points, 0),
    byCause,
    bySource,
    byGame,
  };
}

export async function listPracticeMessages(roomId: string) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(languagePracticeMessages).where(eq(languagePracticeMessages.roomId, roomId)).orderBy(languagePracticeMessages.createdAt).limit(100);
  }, [] as Array<typeof languagePracticeMessages.$inferSelect>);
  if (dbRows.length > 0) return dbRows;
  return memory.practice.filter((row) => row.roomId === roomId);
}

export async function addPracticeMessage(input: { userId: number | null; roomId: string; pairId: string; role: string; content: string }) {
  if (!isLanguagePairId(input.pairId)) return { success: false as const, message: "Unknown language pair." };
  const content = input.content.trim().slice(0, 1000);
  if (!content) return { success: false as const, message: "Message cannot be empty." };
  const row = { ...input, content, createdAt: new Date() };
  memory.practice.push(row);
  await withDb(async (db) => {
    await db.insert(languagePracticeMessages).values(row);
    return true;
  }, false);
  if (input.userId) {
    await awardSky444t(input.userId, "languagePractice", input.roomId);
    await noteEngagement(input.userId, "languagePractice");
  }
  return { success: true as const };
}

export async function tutorLanguage(pairId: string, message: string) {
  if (!isLanguagePairId(pairId)) return { reply: "Unknown language pair.", fallback: true };
  try {
    const { invokeLLM } = await import("./_core/llm");
    const resp = await invokeLLM({
      messages: [
        { role: "system", content: `You are HOPE AI, a patient language tutor for pair ${pairId}. Correct gently, offer a better phrase, and keep replies under 80 words. Never ask for secrets or payment.` },
        { role: "user", content: message.slice(0, 1000) },
      ],
    });
    const reply = String(resp.choices?.[0]?.message?.content || "").trim();
    if (!reply) return { reply: languageTutorFallback(pairId as LanguagePairId, message), fallback: true };
    return { reply, fallback: false };
  } catch {
    return { reply: languageTutorFallback(pairId as LanguagePairId, message), fallback: true };
  }
}

export function previewVideoSubmission(input: { title: string; description?: string; category?: string; videoUrl: string; thumbnailUrl?: string }) {
  return validateVideoSubmission(input);
}

function resolveWagerOutcome(game: CharityWagerGame, roll: number, pick?: string) {
  if (game === "dice") {
    const value = (roll % 100) + 1;
    const target = pick === "under" ? 50 : 50;
    const won = pick === "under" ? value < target : value > target;
    return { outcome: `dice:${value}`, won, payoutMultiplier: 1.9 };
  }
  if (game === "coinflip") {
    const side = roll % 2 === 0 ? "heads" : "tails";
    return { outcome: `coinflip:${side}`, won: (pick || "heads") === side, payoutMultiplier: 1.9 };
  }
  if (game === "wheel") {
    const slots = ["charity", "retry", "boost", "charity", "miss", "win", "miss", "boost"];
    const slot = slots[roll % slots.length];
    return { outcome: `wheel:${slot}`, won: slot === "win" || slot === "boost", payoutMultiplier: slot === "boost" ? 2.4 : 1.8 };
  }
  if (game === "highlow") {
    const value = (roll % 100) + 1;
    const pickHigh = pick !== "low";
    const won = pickHigh ? value >= 50 : value < 50;
    return { outcome: `highlow:${value}:${pickHigh ? "high" : "low"}`, won, payoutMultiplier: 1.9 };
  }
  const ticket = roll % 1000;
  return { outcome: `raffle:${ticket}`, won: ticket % 17 === 0, payoutMultiplier: 8 };
}

export async function playCharityWager(input: {
  userId: number;
  game: string;
  wager: number;
  causeId: string;
  charityBoostBps?: number;
  clientSeed?: string;
  pick?: string;
}) {
  if (!isTokenWagersEnabled()) {
    return { success: false as const, message: "Charity wager games stay fail-closed while ENABLE_TOKEN_WAGERS is false. SKY444T is a $0-value testnet token and real-money wagering is disabled." };
  }
  const { assertWagerAllowed } = await import("./token-ledger");
  const wagerGate = await assertWagerAllowed(input.userId);
  if (!wagerGate.success) return wagerGate;
  const { assertWagerOpen } = await import("./trust-store");
  try {
    await assertWagerOpen();
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Sandbox wagers are paused." };
  }
  if (!CHARITY_WAGER_GAMES.includes(input.game as CharityWagerGame)) return { success: false as const, message: "Unknown wager game." };
  if (!isCharityCauseId(input.causeId)) return { success: false as const, message: "Unknown charity cause." };
  const split = splitCharityWager(input.wager, input.charityBoostBps ?? 0);
  const balance = await getUserSky444tBalance(input.userId);
  if (balance < split.wager) return { success: false as const, message: "Insufficient SKY444T test-token balance." };

  const committed = await takeWagerCommit(input.userId);
  const serverSeed = committed?.serverSeed ?? randomBytes(32).toString("hex");
  const serverSeedHash = committed?.serverSeedHash ?? sha256(serverSeed);
  const clientSeed = (input.clientSeed || randomBytes(8).toString("hex")).slice(0, 64);
  const nonce = (memory.wagerNonce.get(input.userId) ?? 0) + 1;
  memory.wagerNonce.set(input.userId, nonce);
  const roll = fairRoll(serverSeed, clientSeed, nonce);
  const resolved = resolveWagerOutcome(input.game as CharityWagerGame, roll, input.pick);
  const settled = settleCharityWager({ split, won: resolved.won, payoutMultiplier: resolved.payoutMultiplier });

  await creditLedger(input.userId, -split.wager, "charityWager", input.game);
  if (settled.payout > 0) await creditLedger(input.userId, settled.payout, "charityWagerPayout", input.game);
  try {
    const economy = await import("./economy-profitability-store");
    await economy.recordWagerPoolSplit({
      userId: input.userId,
      game: input.game,
      wager: split.wager,
      charityBoostBps: input.charityBoostBps ?? 0,
    });
  } catch {
    // Keep wager settlement available even if the economy ledger is not migrated yet.
  }
  await recordImpact({
    userId: input.userId,
    source: "wager",
    sourceRef: input.game,
    causeId: input.causeId,
    points: settled.charityPoints,
    sandbox: true,
    createdAt: new Date(),
  });
  const round: WagerRoundRow = {
    userId: input.userId,
    game: input.game,
    wager: split.wager,
    charityBoostBps: input.charityBoostBps ?? 0,
    causeId: input.causeId,
    serverSeedHash,
    serverSeed,
    clientSeed,
    nonce,
    outcome: resolved.outcome,
    won: resolved.won,
    payout: settled.payout,
    charityPoints: settled.charityPoints,
    createdAt: new Date(),
  };
  memory.wagerRounds.push(round);
  await withDb(async (db) => {
    await db.insert(charityWagerRounds).values(round);
    return true;
  }, false);

  await noteEngagement(input.userId, "charityWager", { charityPoints: settled.charityPoints, won: resolved.won });
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(async () => {
      await growth.maybeQualifyReferral(input.userId, "charityWager");
      await growth.noteCharityContribution(input.userId, settled.charityPoints, "wager");
      if (resolved.won) await growth.notifyWagerWin(input.userId, input.game, settled.payout);
    });
  } catch {
    // Growth hooks stay best-effort after sandbox wagers.
  }
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteGameWin(input.userId, input.game, resolved.won, nonce);
  } catch {
    // Impact Points stay best-effort after sandbox charity wagers.
  }
  try {
    const habit = await import("./habit-loops-store");
    if (settled.charityPoints > 0) {
      await habit.noteExternalCharity(input.userId, settled.charityPoints, "wager", `wager:${input.userId}:${nonce}:${Date.now()}`);
    }
    if (resolved.won && settled.payout >= 40) {
      await habit.recordTickerHighlight({
        sourceKey: `wager:${input.userId}:${nonce}:${Date.now()}`,
        kind: "big-win",
        actorUserId: input.userId,
        headline: `Big charity wager win: ${settled.payout} SKY444T on ${input.game}`,
        amount: settled.payout,
        href: "/gaming",
      });
    }
  } catch {
    // Boss-goal tables may lag a migration.
  }
  try {
    const karma = await import("./good-karma-store");
    await karma.noteEligibleCharityAction(input.userId, "charity-wager", split.wager, input.game);
  } catch {
    // Karma tables may be unavailable before the Sprint 77 migration.
  }
  return {
    success: true as const,
    game: input.game,
    split,
    won: resolved.won,
    outcome: resolved.outcome,
    payout: settled.payout,
    charityPoints: settled.charityPoints,
    unclaimedPool: settled.unclaimedPool,
    serverSeedHash,
    serverSeed,
    clientSeed,
    nonce,
    roll,
    balance: await getUserSky444tBalance(input.userId),
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

async function takeWagerCommit(userId: number) {
  const memoryCommit = memory.commits.get(userId);
  if (memoryCommit && !memoryCommit.consumed) {
    memoryCommit.consumed = true;
    memory.commits.set(userId, memoryCommit);
    return memoryCommit;
  }
  return withDb(async (db) => {
    const rows = await db.select().from(charityWagerCommits).where(and(eq(charityWagerCommits.userId, userId), eq(charityWagerCommits.consumed, false))).limit(1);
    const row = rows[0];
    if (!row) return null;
    await db.update(charityWagerCommits).set({ consumed: true }).where(eq(charityWagerCommits.id, row.id));
    return { userId, serverSeed: row.serverSeed, serverSeedHash: row.serverSeedHash, consumed: true };
  }, null);
}

export async function commitWagerSeed(userId: number) {
  if (!isTokenWagersEnabled()) {
    return { success: false as const, message: "Charity wager games stay fail-closed while ENABLE_TOKEN_WAGERS is false. SKY444T is a $0-value testnet token and real-money wagering is disabled." };
  }
  const serverSeed = randomBytes(32).toString("hex");
  const serverSeedHash = sha256(serverSeed);
  memory.commits.set(userId, { userId, serverSeed, serverSeedHash, consumed: false });
  await withDb(async (db) => {
    await db.insert(charityWagerCommits).values({ userId, serverSeed, serverSeedHash, consumed: false });
    return true;
  }, false);
  return { success: true as const, serverSeedHash, disclaimer: SKY444T_TOKEN.disclaimer };
}

export async function listWagerHistory(userId: number) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(charityWagerRounds).where(eq(charityWagerRounds.userId, userId)).orderBy(desc(charityWagerRounds.createdAt)).limit(30);
    return rows.map((row) => ({
      game: row.game,
      wager: row.wager,
      causeId: row.causeId,
      serverSeedHash: row.serverSeedHash,
      serverSeed: row.serverSeed,
      clientSeed: row.clientSeed,
      nonce: row.nonce,
      outcome: row.outcome,
      won: row.won,
      payout: row.payout,
      charityPoints: row.charityPoints,
      createdAt: row.createdAt,
    }));
  }, [] as Array<Record<string, unknown>>);
  if (dbRows.length > 0) return dbRows;
  return memory.wagerRounds.filter((row) => row.userId === userId).slice(-30).reverse();
}

export function verifyFairRound(input: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number }) {
  const hash = sha256(input.serverSeed);
  const hashMatches = hash === input.serverSeedHash;
  const roll = fairRoll(input.serverSeed, input.clientSeed, input.nonce);
  return {
    hashMatches,
    computedHash: hash,
    roll,
    dice: (roll % 100) + 1,
    coin: roll % 2 === 0 ? "heads" : "tails",
  };
}

async function recordGamingActivity(userId: number, gameId: string, score: number) {
  const day = utcDayStamp();
  const streak = await bumpStreak(userId, day);
  const game = IMPACT_GAMES.find((item) => item.id === gameId);
  const hitMilestone = Boolean(game && score >= game.milestone);
  for (const challenge of GAMING_DAILY_CHALLENGES) {
    const increment = challenge.kind === "plays" ? 1 : hitMilestone ? 1 : 0;
    if (increment === 0) continue;
    await bumpChallenge(userId, challenge.id, day, increment, challenge.target);
  }
  if (streak.currentStreak >= 3 && streak.lastPlayDay === day) {
    await awardSky444tOnce(userId, "gamingStreak", `streak:${day}`);
  }
}

async function bumpStreak(userId: number, day: string) {
  const current = await getStreak(userId);
  let next = current.currentStreak;
  if (current.lastPlayDay === day) {
    next = Math.max(1, current.currentStreak);
  } else if (current.lastPlayDay && daysBetween(current.lastPlayDay, day) === 1) {
    next = current.currentStreak + 1;
  } else {
    next = 1;
  }
  const best = Math.max(current.bestStreak, next);
  const row = { userId, currentStreak: next, bestStreak: best, lastPlayDay: day };
  memory.streaks.set(userId, row);
  await withDb(async (db) => {
    await db.insert(gamingPlayerStreaks).values(row).onDuplicateKeyUpdate({
      set: { currentStreak: next, bestStreak: best, lastPlayDay: day },
    });
    return true;
  }, false);
  return row;
}

function daysBetween(from: string, to: string) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

async function getStreak(userId: number): Promise<StreakRow> {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(gamingPlayerStreaks).where(eq(gamingPlayerStreaks.userId, userId)).limit(1);
    const row = rows[0];
    return row ? { userId, currentStreak: row.currentStreak, bestStreak: row.bestStreak, lastPlayDay: row.lastPlayDay } : null;
  }, null as StreakRow | null);
  return dbRow ?? memory.streaks.get(userId) ?? { userId, currentStreak: 0, bestStreak: 0, lastPlayDay: null };
}

async function bumpChallenge(userId: number, challengeId: string, dayStamp: string, increment: number, target: number) {
  const existing = (await listChallengeRows(userId, dayStamp)).find((row) => row.challengeId === challengeId);
  const progress = Math.min(target, (existing?.progress ?? 0) + increment);
  const completed = progress >= target;
  const wasCompleted = existing?.completed ?? false;
  const row = { userId, challengeId, dayStamp, progress, completed };
  memory.challenges = memory.challenges.filter((item) => !(item.userId === userId && item.challengeId === challengeId && item.dayStamp === dayStamp));
  memory.challenges.push(row);
  await withDb(async (db) => {
    await db.insert(gamingChallengeCompletions).values(row).onDuplicateKeyUpdate({
      set: { progress, completed },
    });
    return true;
  }, false);
  if (completed && !wasCompleted) {
    await awardSky444tOnce(userId, "gamingDailyChallenge", `${challengeId}:${dayStamp}`);
  }
}

async function listChallengeRows(userId: number, dayStamp: string) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(gamingChallengeCompletions).where(and(eq(gamingChallengeCompletions.userId, userId), eq(gamingChallengeCompletions.dayStamp, dayStamp)));
    return rows.map((row) => ({ userId, challengeId: row.challengeId, dayStamp, progress: row.progress, completed: row.completed }));
  }, null as ChallengeRow[] | null);
  if (dbRows) return dbRows;
  return memory.challenges.filter((row) => row.userId === userId && row.dayStamp === dayStamp);
}

export async function getGamingHubState(userId?: number | null) {
  const day = utcDayStamp();
  const streak = userId ? await getStreak(userId) : { currentStreak: 0, bestStreak: 0, lastPlayDay: null };
  const rows = userId ? await listChallengeRows(userId, day) : [];
  return {
    day,
    streak,
    challenges: GAMING_DAILY_CHALLENGES.map((challenge) => {
      const row = rows.find((item) => item.challengeId === challenge.id);
      return {
        ...challenge,
        progress: row?.progress ?? 0,
        completed: row?.completed ?? false,
      };
    }),
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}
