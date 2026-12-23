import { desc, eq, sql } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "./db";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { SKY444T_TOKEN, isFinancialSandboxEnabled, sky444tShopPrice } from "@shared/sky444t-treasury";
import {
  DEFAULT_FEE_CONFIG,
  ECONOMY_DISCLAIMER,
  FEATURED_VENDOR_SLOTS,
  PREMIUM_CREATOR_OFFERS,
  SCHOOL_PRICING_TIERS,
  TOKEN_SINK_CATALOG,
  VENDOR_BADGE_TIERS,
  financialCheckoutGate,
  isPremiumCreatorOfferId,
  isSchoolTierId,
  isTokenSinkId,
  projectUnitEconomics,
  recycleSinkSpend,
  splitCharityWagerEconomy,
  splitCreatorRevenue,
  splitMarketplaceGmv,
  splitSchoolTuition,
  vendorBadgeForTrust,
  remainingBalancedSupply,
  type EconomyFeeConfig,
  type UnitEconomicsInput,
} from "@shared/economy-model";
import {
  economyCreatorEarnings,
  economyFeaturedSlots,
  economyFeeConfig,
  economyRevenueLedger,
  economySchoolEnrollments,
  economyTokenSinkEvents,
  economyTreasuryRecycle,
  economyVendorProfiles,
  economyWagerPoolLedger,
} from "../drizzle/schema-extended";
import { debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { sky444tLedger } from "../drizzle/schema-extended";

type LedgerEvent = {
  userId: number | null;
  stream: string;
  eventType: string;
  grossAmount: number;
  platformAmount: number;
  charityAmount: number;
  counterpartyAmount: number;
  unit: string;
  ref?: string | null;
  sandbox: boolean;
  createdAt: Date;
};

type CreatorEarning = {
  creatorId: number;
  payerId: number | null;
  offerId: string;
  grossAmount: number;
  creatorAmount: number;
  platformAmount: number;
  charityAmount: number;
  sandbox: boolean;
  createdAt: Date;
};

type SinkEvent = { userId: number; sinkId: string; amount: number; burned: number; recycled: number; ref?: string; createdAt: Date };
type RecycleEvent = { source: string; sourceRef?: string; recycled: number; burned: number; createdAt: Date };
type Enrollment = { userId: number; tierId: string; priceCents: number; priceSky444t: number; status: string; checkoutMode: string; createdAt: Date };
type WagerPool = { userId: number; game: string; wager: number; platformSustainability: number; charityPool: number; playerRewardPool: number; createdAt: Date };
type VendorProfile = {
  vendorName: string;
  vendorFingerprint: string;
  badgeTier: string;
  trustScore: number;
  escrowRating: number;
  pgpVerified: boolean;
  featuredSlotId: string | null;
};
type FeaturedSlot = { slotId: string; label: string; vendorFingerprint: string | null; monthlySky444t: number; status: string };

const memory = {
  seeded: false,
  config: { ...DEFAULT_FEE_CONFIG } as EconomyFeeConfig,
  ledger: [] as LedgerEvent[],
  earnings: [] as CreatorEarning[],
  sinks: [] as SinkEvent[],
  recycle: [] as RecycleEvent[],
  enrollments: [] as Enrollment[],
  wagerPools: [] as WagerPool[],
  vendors: [] as VendorProfile[],
  slots: FEATURED_VENDOR_SLOTS.map((slot) => ({
    slotId: slot.slotId,
    label: slot.label,
    vendorFingerprint: null as string | null,
    monthlySky444t: slot.monthlySky444t,
    status: "available",
  })) as FeaturedSlot[],
  burned: 0,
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

function configFromRow(row: typeof economyFeeConfig.$inferSelect): EconomyFeeConfig {
  return {
    ...DEFAULT_FEE_CONFIG,
    marketplacePlatformBps: row.marketplacePlatformBps,
    marketplaceCharityBps: row.marketplaceCharityBps,
    marketplaceVendorBps: row.marketplaceVendorBps,
    creatorShareBps: row.creatorShareBps,
    creatorPlatformBps: row.creatorPlatformBps,
    creatorCharityBps: row.creatorCharityBps,
    wagerPlatformBps: row.wagerPlatformBps,
    wagerCharityBps: row.wagerCharityBps,
    schoolProMonthlyCents: row.schoolProMonthlyCents,
    schoolCertificationCents: row.schoolCertificationCents,
    sinkBurnBps: row.sinkBurnBps,
    sinkRecycleBps: row.sinkRecycleBps,
  };
}

export async function seedEconomyModel() {
  if (memory.vendors.length === 0) {
    const seen = new Set<string>();
    for (const product of SUPER_SHOP_CATALOG) {
      if (seen.has(product.vendorFingerprint)) continue;
      seen.add(product.vendorFingerprint);
      memory.vendors.push({
        vendorName: product.vendorName,
        vendorFingerprint: product.vendorFingerprint,
        badgeTier: vendorBadgeForTrust(product.trustScore, product.escrowRating, product.pgpVerified) ?? "verified",
        trustScore: product.trustScore,
        escrowRating: product.escrowRating,
        pgpVerified: product.pgpVerified,
        featuredSlotId: product.featured ? FEATURED_VENDOR_SLOTS[seen.size % FEATURED_VENDOR_SLOTS.length]?.slotId ?? null : null,
      });
    }
    for (const vendor of memory.vendors) {
      if (!vendor.featuredSlotId) continue;
      const slot = memory.slots.find((item) => item.slotId === vendor.featuredSlotId);
      if (slot && !slot.vendorFingerprint) {
        slot.vendorFingerprint = vendor.vendorFingerprint;
        slot.status = "occupied";
      }
    }
  }
  memory.seeded = true;

  await withDb(async (db) => {
    await db.insert(economyFeeConfig).values({
      configKey: "default",
      marketplacePlatformBps: DEFAULT_FEE_CONFIG.marketplacePlatformBps,
      marketplaceCharityBps: DEFAULT_FEE_CONFIG.marketplaceCharityBps,
      marketplaceVendorBps: DEFAULT_FEE_CONFIG.marketplaceVendorBps,
      creatorShareBps: DEFAULT_FEE_CONFIG.creatorShareBps,
      creatorPlatformBps: DEFAULT_FEE_CONFIG.creatorPlatformBps,
      creatorCharityBps: DEFAULT_FEE_CONFIG.creatorCharityBps,
      wagerPlatformBps: DEFAULT_FEE_CONFIG.wagerPlatformBps,
      wagerCharityBps: DEFAULT_FEE_CONFIG.wagerCharityBps,
      schoolProMonthlyCents: DEFAULT_FEE_CONFIG.schoolProMonthlyCents,
      schoolCertificationCents: DEFAULT_FEE_CONFIG.schoolCertificationCents,
      sinkBurnBps: DEFAULT_FEE_CONFIG.sinkBurnBps,
      sinkRecycleBps: DEFAULT_FEE_CONFIG.sinkRecycleBps,
    }).onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

    for (const vendor of memory.vendors) {
      await db.insert(economyVendorProfiles).values({
        vendorName: vendor.vendorName,
        vendorFingerprint: vendor.vendorFingerprint,
        badgeTier: vendor.badgeTier,
        trustScore: vendor.trustScore,
        escrowRating: String(vendor.escrowRating),
        pgpVerified: vendor.pgpVerified,
        featuredSlotId: vendor.featuredSlotId,
      }).onDuplicateKeyUpdate({
        set: {
          vendorName: vendor.vendorName,
          badgeTier: vendor.badgeTier,
          trustScore: vendor.trustScore,
          escrowRating: String(vendor.escrowRating),
          pgpVerified: vendor.pgpVerified,
        },
      });
    }
    for (const slot of memory.slots) {
      await db.insert(economyFeaturedSlots).values(slot).onDuplicateKeyUpdate({
        set: { label: slot.label, monthlySky444t: slot.monthlySky444t },
      });
    }
    return true;
  }, false);
}

export async function getFeeConfig(): Promise<EconomyFeeConfig> {
  await seedEconomyModel();
  const dbConfig = await withDb(async (db) => {
    const rows = await db.select().from(economyFeeConfig).where(eq(economyFeeConfig.configKey, "default")).limit(1);
    return rows[0] ? configFromRow(rows[0]) : null;
  }, null as EconomyFeeConfig | null);
  return dbConfig ?? memory.config;
}

async function writeLedger(event: LedgerEvent) {
  memory.ledger.push(event);
  await withDb(async (db) => {
    await db.insert(economyRevenueLedger).values(event);
    return true;
  }, false);
}

async function writeRecycle(event: RecycleEvent) {
  memory.recycle.push(event);
  memory.burned += event.burned;
  await withDb(async (db) => {
    await db.insert(economyTreasuryRecycle).values(event);
    return true;
  }, false);
}

async function debitUser(userId: number, amount: number, reason: string, ref?: string) {
  return debitSky444t(userId, amount, reason, ref);
}

export async function recordMarketplaceSettlement(input: { userId: number; grossSky444t: number; ref?: string }) {
  const config = await getFeeConfig();
  const split = splitMarketplaceGmv(input.grossSky444t, config);
  await writeLedger({
    userId: input.userId,
    stream: "marketplace",
    eventType: "sandbox_checkout",
    grossAmount: split.gmv,
    platformAmount: split.platform,
    charityAmount: split.charity,
    counterpartyAmount: split.vendor,
    unit: "SKY444T",
    ref: input.ref,
    sandbox: true,
    createdAt: new Date(),
  });
  const recycle = recycleSinkSpend(Math.max(1, split.platform + split.charity), config);
  await writeRecycle({ source: "marketplace", sourceRef: input.ref, recycled: recycle.recycled, burned: recycle.burned, createdAt: new Date() });
  return split;
}

export async function recordWagerPoolSplit(input: { userId: number; game: string; wager: number; charityBoostBps?: number }) {
  const config = await getFeeConfig();
  const split = splitCharityWagerEconomy(input.wager, input.charityBoostBps ?? 0, config);
  const row: WagerPool = {
    userId: input.userId,
    game: input.game,
    wager: split.wager,
    platformSustainability: split.platformSustainability,
    charityPool: split.charityPool,
    playerRewardPool: split.playerRewardPool,
    createdAt: new Date(),
  };
  memory.wagerPools.push(row);
  await withDb(async (db) => {
    await db.insert(economyWagerPoolLedger).values(row);
    return true;
  }, false);
  await writeLedger({
    userId: input.userId,
    stream: "charity_wager",
    eventType: "wager_split",
    grossAmount: split.wager,
    platformAmount: split.platformSustainability,
    charityAmount: split.charityPool,
    counterpartyAmount: split.playerRewardPool,
    unit: "SKY444T",
    ref: input.game,
    sandbox: true,
    createdAt: new Date(),
  });
  return split;
}

export async function getMarketplaceEconomy() {
  await seedEconomyModel();
  const config = await getFeeConfig();
  const vendors = await withDb(async (db) => {
    const rows = await db.select().from(economyVendorProfiles);
    return rows.map((row) => ({
      vendorName: row.vendorName,
      vendorFingerprint: row.vendorFingerprint,
      badgeTier: row.badgeTier,
      trustScore: row.trustScore,
      escrowRating: Number(row.escrowRating),
      pgpVerified: row.pgpVerified,
      featuredSlotId: row.featuredSlotId,
    }));
  }, memory.vendors);
  const slots = await withDb(async (db) => db.select().from(economyFeaturedSlots), memory.slots);
  return {
    config,
    takeRate: {
      platformBps: config.marketplacePlatformBps,
      charityBps: config.marketplaceCharityBps,
      vendorBps: config.marketplaceVendorBps,
      label: `${config.marketplacePlatformBps / 100}% platform · ${config.marketplaceCharityBps / 100}% charity · ${config.marketplaceVendorBps / 100}% vendor`,
    },
    badgeTiers: VENDOR_BADGE_TIERS,
    vendors: vendors.length > 0 ? vendors : memory.vendors,
    featuredSlots: slots.length > 0 ? slots : memory.slots,
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    disclaimer: ECONOMY_DISCLAIMER,
    token: SKY444T_TOKEN,
  };
}

export async function purchaseFeaturedSlot(userId: number, slotId: string, vendorFingerprint: string) {
  const gate = financialCheckoutGate("Featured vendor slots");
  if (!gate.ok) return { success: false as const, message: gate.message };
  await seedEconomyModel();
  const slot = memory.slots.find((item) => item.slotId === slotId);
  if (!slot) return { success: false as const, message: "Unknown featured slot." };
  const vendor = memory.vendors.find((item) => item.vendorFingerprint === vendorFingerprint);
  if (!vendor) return { success: false as const, message: "Unknown vendor fingerprint." };
  const debit = await debitUser(userId, slot.monthlySky444t, "featuredSlot", slotId);
  if (!debit.success) return debit;
  const recycle = recycleSinkSpend(slot.monthlySky444t, await getFeeConfig());
  await writeRecycle({ source: "featured-slot", sourceRef: slotId, recycled: recycle.recycled, burned: recycle.burned, createdAt: new Date() });
  slot.vendorFingerprint = vendorFingerprint;
  slot.status = "occupied";
  vendor.featuredSlotId = slotId;
  await writeLedger({
    userId,
    stream: "marketplace",
    eventType: "featured_slot",
    grossAmount: slot.monthlySky444t,
    platformAmount: slot.monthlySky444t,
    charityAmount: 0,
    counterpartyAmount: 0,
    unit: "SKY444T",
    ref: slotId,
    sandbox: true,
    createdAt: new Date(),
  });
  await withDb(async (db) => {
    await db.update(economyFeaturedSlots).set({ vendorFingerprint, status: "occupied" }).where(eq(economyFeaturedSlots.slotId, slotId));
    await db.update(economyVendorProfiles).set({ featuredSlotId: slotId }).where(eq(economyVendorProfiles.vendorFingerprint, vendorFingerprint));
    return true;
  }, false);
  return { success: true as const, slot, recycle, disclaimer: ECONOMY_DISCLAIMER };
}

export async function spendTokenSink(userId: number, sinkId: string) {
  const gate = financialCheckoutGate("Token sinks");
  if (!gate.ok) return { success: false as const, message: gate.message };
  if (!isTokenSinkId(sinkId)) return { success: false as const, message: "Unknown token sink." };
  const sink = TOKEN_SINK_CATALOG.find((item) => item.id === sinkId)!;
  const recycle = recycleSinkSpend(sink.costSky444t, await getFeeConfig());
  const debit = await debitUser(userId, sink.costSky444t, "tokenSink", sinkId);
  if (!debit.success) return debit;
  const event: SinkEvent = { userId, sinkId, amount: sink.costSky444t, burned: recycle.burned, recycled: recycle.recycled, ref: sinkId, createdAt: new Date() };
  memory.sinks.push(event);
  await withDb(async (db) => {
    await db.insert(economyTokenSinkEvents).values(event);
    return true;
  }, false);
  await writeRecycle({ source: "token-sink", sourceRef: sinkId, recycled: recycle.recycled, burned: recycle.burned, createdAt: new Date() });
  await writeLedger({
    userId,
    stream: "token_sink",
    eventType: sinkId,
    grossAmount: sink.costSky444t,
    platformAmount: recycle.recycled,
    charityAmount: 0,
    counterpartyAmount: recycle.burned,
    unit: "SKY444T",
    ref: sinkId,
    sandbox: true,
    createdAt: new Date(),
  });
  return { success: true as const, sink, recycle, balance: await getUserSky444tBalance(userId), disclaimer: ECONOMY_DISCLAIMER };
}

export async function recordCreatorOffer(input: { payerId: number; creatorId: number; offerId: string }) {
  const gate = financialCheckoutGate("Creator monetization");
  if (!gate.ok) return { success: false as const, message: gate.message };
  if (!isPremiumCreatorOfferId(input.offerId)) return { success: false as const, message: "Unknown creator offer." };
  const offer = PREMIUM_CREATOR_OFFERS.find((item) => item.id === input.offerId)!;
  const split = splitCreatorRevenue(offer.priceSky444t, await getFeeConfig());
  const debit = await debitUser(input.payerId, offer.priceSky444t, "creatorOffer", input.offerId);
  if (!debit.success) return debit;
  const earning: CreatorEarning = {
    creatorId: input.creatorId,
    payerId: input.payerId,
    offerId: input.offerId,
    grossAmount: split.gross,
    creatorAmount: split.creator,
    platformAmount: split.platform,
    charityAmount: split.charity,
    sandbox: true,
    createdAt: new Date(),
  };
  memory.earnings.push(earning);
  await withDb(async (db) => {
    await db.insert(economyCreatorEarnings).values(earning);
    return true;
  }, false);
  await writeLedger({
    userId: input.payerId,
    stream: "creator",
    eventType: input.offerId,
    grossAmount: split.gross,
    platformAmount: split.platform,
    charityAmount: split.charity,
    counterpartyAmount: split.creator,
    unit: "SKY444T",
    ref: String(input.creatorId),
    sandbox: true,
    createdAt: new Date(),
  });
  return { success: true as const, offer, split, disclaimer: ECONOMY_DISCLAIMER };
}

export async function listCreatorEarnings(creatorId?: number) {
  const dbRows = await withDb(async (db) => {
    const rows = creatorId
      ? await db.select().from(economyCreatorEarnings).where(eq(economyCreatorEarnings.creatorId, creatorId)).orderBy(desc(economyCreatorEarnings.createdAt)).limit(40)
      : await db.select().from(economyCreatorEarnings).orderBy(desc(economyCreatorEarnings.createdAt)).limit(40);
    return rows;
  }, [] as CreatorEarning[]);
  const rows = dbRows.length > 0 ? dbRows : memory.earnings.filter((row) => !creatorId || row.creatorId === creatorId).slice(-40).reverse();
  const totals = rows.reduce(
    (acc, row) => ({
      gross: acc.gross + row.grossAmount,
      creator: acc.creator + row.creatorAmount,
      platform: acc.platform + row.platformAmount,
      charity: acc.charity + row.charityAmount,
    }),
    { gross: 0, creator: 0, platform: 0, charity: 0 },
  );
  return {
    offers: PREMIUM_CREATOR_OFFERS,
    split: { creatorBps: DEFAULT_FEE_CONFIG.creatorShareBps, platformBps: DEFAULT_FEE_CONFIG.creatorPlatformBps, charityBps: DEFAULT_FEE_CONFIG.creatorCharityBps },
    rows,
    totals,
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    disclaimer: ECONOMY_DISCLAIMER,
  };
}

function schoolPriceSky444t(tierId: string, config: EconomyFeeConfig) {
  if (tierId === "pro") return Math.max(1, Math.round(config.schoolProMonthlyCents / 10));
  if (tierId === "certification") return Math.max(1, Math.round(config.schoolCertificationCents / 10));
  return 0;
}

export async function getSchoolPricing(userId?: number | null) {
  const config = await getFeeConfig();
  const enrollments = userId
    ? await withDb(async (db) => {
        const rows = await db.select().from(economySchoolEnrollments).where(eq(economySchoolEnrollments.userId, userId));
        return rows.map((row) => row.tierId);
      }, memory.enrollments.filter((row) => row.userId === userId).map((row) => row.tierId))
    : [];
  return {
    tiers: SCHOOL_PRICING_TIERS.map((tier) => ({
      ...tier,
      priceSky444t: schoolPriceSky444t(tier.id, config),
      enrolled: tier.id === "core" || enrollments.includes(tier.id),
    })),
    stripeReady: Boolean(process.env.STRIPE_SECRET_KEY),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    disclaimer: ECONOMY_DISCLAIMER,
  };
}

export async function checkoutSchoolTier(userId: number, tierId: string, origin?: string) {
  if (tierId === "core") return { success: true as const, tierId, message: "Core Sky School tracks stay free." };
  const gate = financialCheckoutGate("Sky School Pro and Certification checkout");
  if (!gate.ok) return { success: false as const, message: gate.message };
  if (!isSchoolTierId(tierId) || tierId === "core") return { success: false as const, message: "Unknown paid school tier." };
  const config = await getFeeConfig();
  const priceCents = tierId === "pro" ? config.schoolProMonthlyCents : config.schoolCertificationCents;
  const priceSky444t = schoolPriceSky444t(tierId, config);
  const tuition = splitSchoolTuition(priceCents, config);

  if (process.env.STRIPE_SECRET_KEY) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-05-27.dahlia" as any });
    const session = await stripe.checkout.sessions.create({
      mode: tierId === "pro" ? "subscription" : "payment",
      success_url: `${origin || "http://localhost:3000"}/sky-school?checkout=success`,
      cancel_url: `${origin || "http://localhost:3000"}/sky-school?checkout=cancel`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: priceCents,
            product_data: { name: tierId === "pro" ? "Sky School Pro" : "Sky School Certification" },
            ...(tierId === "pro" ? { recurring: { interval: "month" as const } } : {}),
          },
        },
      ],
      metadata: { userId: String(userId), tierId, sandbox: "true" },
    });
    return {
      success: true as const,
      checkoutMode: "stripe" as const,
      sessionId: session.id,
      url: session.url,
      tuition,
      message: "Stripe sandbox checkout session created. No live production charge is implied.",
    };
  }

  const debit = await debitUser(userId, priceSky444t, "schoolTier", tierId);
  if (!debit.success) return debit;
  const enrollment: Enrollment = {
    userId,
    tierId,
    priceCents,
    priceSky444t,
    status: "sandbox_recorded",
    checkoutMode: "sandbox",
    createdAt: new Date(),
  };
  memory.enrollments = memory.enrollments.filter((row) => !(row.userId === userId && row.tierId === tierId));
  memory.enrollments.push(enrollment);
  await withDb(async (db) => {
    await db.insert(economySchoolEnrollments).values(enrollment).onDuplicateKeyUpdate({
      set: { status: "sandbox_recorded", checkoutMode: "sandbox", priceCents, priceSky444t },
    });
    return true;
  }, false);
  await writeLedger({
    userId,
    stream: "sky_school",
    eventType: tierId,
    grossAmount: priceSky444t,
    platformAmount: Math.round(priceSky444t * (config.schoolPlatformBps / 10_000)),
    charityAmount: Math.round(priceSky444t * (config.schoolCharityBps / 10_000)),
    counterpartyAmount: 0,
    unit: "SKY444T",
    ref: tierId,
    sandbox: true,
    createdAt: new Date(),
  });
  if (tierId === "pro") {
    try {
      const growth = await import("./growth-store");
      await growth.safeGrowthHook(() => growth.payAffiliateCommission({
        spenderUserId: userId,
        spendSky444t: priceSky444t,
        kind: "skySchoolPro",
        ref: `school-pro:${userId}`,
        platformTake: Math.round(priceSky444t * (config.schoolPlatformBps / 10_000)),
      }));
    } catch {
      // Affiliate commission stays best-effort after school checkout.
    }
  }
  return {
    success: true as const,
    checkoutMode: "sandbox" as const,
    enrollment,
    tuition,
    message: "Sandbox school enrollment recorded with $0-value SKY444T. Stripe keys are unset, so no card checkout was opened.",
  };
}

async function sumLedger() {
  const dbTotals = await withDb(async (db) => {
    const rows = await db.select({
      gmv: sql<number>`COALESCE(SUM(${economyRevenueLedger.grossAmount}), 0)`,
      platform: sql<number>`COALESCE(SUM(${economyRevenueLedger.platformAmount}), 0)`,
      charity: sql<number>`COALESCE(SUM(${economyRevenueLedger.charityAmount}), 0)`,
      counterparty: sql<number>`COALESCE(SUM(${economyRevenueLedger.counterpartyAmount}), 0)`,
    }).from(economyRevenueLedger);
    return {
      gmv: Number(rows[0]?.gmv ?? 0),
      platform: Number(rows[0]?.platform ?? 0),
      charity: Number(rows[0]?.charity ?? 0),
      counterparty: Number(rows[0]?.counterparty ?? 0),
    };
  }, null as { gmv: number; platform: number; charity: number; counterparty: number } | null);
  if (dbTotals && (dbTotals.gmv > 0 || dbTotals.platform > 0)) return dbTotals;
  return memory.ledger.reduce(
    (acc, row) => ({
      gmv: acc.gmv + row.grossAmount,
      platform: acc.platform + row.platformAmount,
      charity: acc.charity + row.charityAmount,
      counterparty: acc.counterparty + row.counterpartyAmount,
    }),
    { gmv: 0, platform: 0, charity: 0, counterparty: 0 },
  );
}

async function circulatingAndBurned() {
  const circulating = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${sky444tLedger.amount}), 0)` }).from(sky444tLedger);
    return Math.max(0, Number(rows[0]?.total ?? 0));
  }, 0);
  const burnedDb = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${economyTreasuryRecycle.burned}), 0)` }).from(economyTreasuryRecycle);
    return Number(rows[0]?.total ?? 0);
  }, memory.burned);
  const recycledDb = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${economyTreasuryRecycle.recycled}), 0)` }).from(economyTreasuryRecycle);
    return Number(rows[0]?.total ?? 0);
  }, memory.recycle.reduce((sum, row) => sum + row.recycled, 0));
  const sinkVolume = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${economyTokenSinkEvents.amount}), 0)` }).from(economyTokenSinkEvents);
    return Number(rows[0]?.total ?? 0);
  }, memory.sinks.reduce((sum, row) => sum + row.amount, 0));
  return { circulating, burned: burnedDb || memory.burned, recycled: recycledDb, sinkVolume };
}

export async function getEconomyDashboard(simulator?: Partial<UnitEconomicsInput>) {
  await seedEconomyModel();
  const config = await getFeeConfig();
  const ledger = await sumLedger();
  const treasury = await circulatingAndBurned();
  const remaining = remainingBalancedSupply({ circulating: treasury.circulating, burned: treasury.burned });
  const creator = await listCreatorEarnings();
  const modeled = projectUnitEconomics({
    monthlyVisitors: simulator?.monthlyVisitors ?? 12_000,
    conversionRateBps: simulator?.conversionRateBps ?? 250,
    averageOrderSky444t: simulator?.averageOrderSky444t ?? 180,
    marketplacePlatformBps: simulator?.marketplacePlatformBps ?? config.marketplacePlatformBps,
    marketplaceCharityBps: simulator?.marketplaceCharityBps ?? config.marketplaceCharityBps,
    creatorGrossSky444t: simulator?.creatorGrossSky444t ?? 8_000,
    creatorPlatformBps: simulator?.creatorPlatformBps ?? config.creatorPlatformBps,
    creatorCharityBps: simulator?.creatorCharityBps ?? config.creatorCharityBps,
    schoolProSubscribers: simulator?.schoolProSubscribers ?? 80,
    schoolCertifications: simulator?.schoolCertifications ?? 12,
    schoolProPriceSky444t: simulator?.schoolProPriceSky444t ?? 120,
    schoolCertPriceSky444t: simulator?.schoolCertPriceSky444t ?? 490,
    featuredSlotSales: simulator?.featuredSlotSales ?? 6,
    sinkSpendSky444t: simulator?.sinkSpendSky444t ?? 1_400,
    monthlyOpexSky444t: simulator?.monthlyOpexSky444t ?? 4_500,
    wagerVolumeSky444t: simulator?.wagerVolumeSky444t ?? 6_000,
  });
  const sinkVelocity = treasury.circulating > 0 ? Number((treasury.sinkVolume / treasury.circulating).toFixed(4)) : 0;
  return {
    token: SKY444T_TOKEN,
    disclaimer: ECONOMY_DISCLAIMER,
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    stripeReady: Boolean(process.env.STRIPE_SECRET_KEY),
    config,
    ledger: {
      grossMerchandiseValue: ledger.gmv,
      netPlatformRevenue: ledger.platform,
      charityImpactGenerated: ledger.charity,
      creatorOrVendorPayouts: ledger.counterparty,
      eventCount: memory.ledger.length,
    },
    treasury: {
      totalSupply: SKY444T_TOKEN.totalSupply,
      circulating: treasury.circulating,
      burned: treasury.burned,
      recycled: treasury.recycled,
      remaining,
      sinkVolume: treasury.sinkVolume,
      sinkVelocity,
    },
    creator,
    marketplace: await getMarketplaceEconomy(),
    school: await getSchoolPricing(),
    sinks: TOKEN_SINK_CATALOG,
    modeled,
    recentLedger: memory.ledger.slice(-12).reverse(),
  };
}

export async function listRecentLedger(limit = 20) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(economyRevenueLedger).orderBy(desc(economyRevenueLedger.createdAt)).limit(limit);
    return rows;
  }, [] as LedgerEvent[]);
  return dbRows.length > 0 ? dbRows : memory.ledger.slice(-limit).reverse();
}

export function previewShopSplit(priceCents: number) {
  return splitMarketplaceGmv(sky444tShopPrice(priceCents));
}
