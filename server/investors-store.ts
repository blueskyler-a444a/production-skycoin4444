import { desc, gte, sql } from "drizzle-orm";
import {
  charityCampaigns,
  investorOperatingCosts,
  investorPortalContent,
  users,
} from "../drizzle/schema";
import { dropshipOrders } from "../drizzle/schema-extended";
import {
  formatInvestorMetric,
  resolveInvestorStage,
  type InvestorMetricsSnapshot,
} from "@shared/investors";
import { getDb } from "./db";

const memoryContent = new Map<string, string>();
const memoryCosts: Array<{ id: number; label: string; amountUsd: number; period: string; notes: string }> = [];
let costSeq = 1;

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

async function countOrNull(query: Promise<Array<{ value: number }>>): Promise<number | null> {
  try {
    const rows = await query;
    const value = Number(rows[0]?.value);
    return Number.isFinite(value) ? value : 0;
  } catch {
    return null;
  }
}

export async function loadInvestorMetrics(): Promise<InvestorMetricsSnapshot> {
  const db = await getDb().catch(() => null);
  if (!db) {
    return { signups: null, dau: null, wau: null, orders: null, charityTotal: null };
  }
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const signups = await countOrNull(db.select({ value: sql<number>`count(*)` }).from(users));
  const dau = await countOrNull(db.select({ value: sql<number>`count(*)` }).from(users).where(gte(users.lastSignedIn, dayAgo)));
  const wau = await countOrNull(db.select({ value: sql<number>`count(*)` }).from(users).where(gte(users.lastSignedIn, weekAgo)));
  let orders: number | null = null;
  try {
    const rows = await db.select({ value: sql<number>`count(*)` }).from(dropshipOrders);
    orders = Number(rows[0]?.value ?? 0);
  } catch {
    orders = null;
  }
  let charityTotal: number | null = null;
  try {
    const rows = await db.select({ value: sql<number>`coalesce(sum(${charityCampaigns.raisedAmount}), 0)` }).from(charityCampaigns);
    charityTotal = Number(rows[0]?.value ?? 0);
  } catch {
    charityTotal = null;
  }
  return { signups, dau, wau, orders, charityTotal };
}

export async function getInvestorPortalPayload() {
  const metrics = await loadInvestorMetrics();
  const contentRows = await withDb(async (db) => db.select().from(investorPortalContent), [] as Array<typeof investorPortalContent.$inferSelect>);
  const content: Record<string, string> = {};
  for (const [key, value] of memoryContent) content[key] = value;
  for (const row of contentRows) content[row.section] = row.body;
  const storedCosts = await withDb(
    async (db) => db.select().from(investorOperatingCosts).orderBy(desc(investorOperatingCosts.updatedAt)),
    [] as Array<typeof investorOperatingCosts.$inferSelect>,
  );
  const costs = storedCosts.length > 0
    ? storedCosts.map((row) => ({
      id: row.id,
      label: row.label,
      amountUsd: Number(row.amountUsd),
      period: row.period,
      notes: row.notes ?? "",
    }))
    : memoryCosts;
  return {
    metrics: {
      signups: formatInvestorMetric(metrics.signups),
      dau: formatInvestorMetric(metrics.dau),
      wau: formatInvestorMetric(metrics.wau),
      orders: formatInvestorMetric(metrics.orders),
      charityTotal: formatInvestorMetric(metrics.charityTotal),
    },
    rawMetrics: metrics,
    stage: resolveInvestorStage(metrics),
    content,
    operatingCosts: costs.map((row) => ({
      id: row.id,
      label: row.label,
      amountUsd: Number(row.amountUsd),
      period: row.period,
      notes: row.notes ?? "",
    })),
    financialFeaturesEnabled: process.env.ENABLE_FINANCIAL_FEATURES === "true",
  };
}

export async function saveInvestorSection(section: string, body: string, updatedBy: number) {
  memoryContent.set(section, body);
  await withDb(async (db) => {
    await db.insert(investorPortalContent).values({
      section,
      body,
      updatedBy,
      updatedAt: Date.now(),
    }).onDuplicateKeyUpdate({ set: { body, updatedBy, updatedAt: Date.now() } });
    return true;
  }, false);
  return { success: true };
}

export async function saveInvestorCost(input: { label: string; amountUsd: number; period: string; notes?: string }) {
  const row = { id: costSeq++, label: input.label, amountUsd: input.amountUsd, period: input.period, notes: input.notes ?? "" };
  memoryCosts.unshift(row);
  await withDb(async (db) => {
    await db.insert(investorOperatingCosts).values({
      label: input.label,
      amountUsd: String(input.amountUsd),
      period: input.period,
      notes: input.notes ?? "",
      updatedAt: Date.now(),
    });
    return true;
  }, false);
  return row;
}
