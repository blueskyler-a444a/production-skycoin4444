import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { skyPlusSubscriptions } from "../drizzle/schema";
import { shopStripeMode } from "@shared/shop-checkout";
import { SKY_PLUS_PRICE_CENTS, SKY_PLUS_PRICE_USD } from "@shared/sky-plus";
import { getDb } from "./db";

const memory = new Map<number, { status: string; stripeCustomerId: string | null; stripeSubscriptionId: string | null; currentPeriodEnd: number | null }>();

function stripeClient() {
  if (shopStripeMode(process.env.STRIPE_SECRET_KEY) !== "test") return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY as string, { apiVersion: "2026-05-27.dahlia" as any });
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

export function skyPlusPublicConfig() {
  const mode = shopStripeMode(process.env.STRIPE_SECRET_KEY);
  return {
    priceUsd: SKY_PLUS_PRICE_USD,
    stripeMode: mode,
    stripeTestReady: mode === "test",
    liveKeysBlocked: mode === "blocked-live",
    financialFeaturesEnabled: process.env.ENABLE_FINANCIAL_FEATURES === "true",
  };
}

export async function getSkyPlusStatus(userId: number) {
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(skyPlusSubscriptions).where(eq(skyPlusSubscriptions.userId, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  const memoryRow = memory.get(userId);
  const status = stored?.status ?? memoryRow?.status ?? "none";
  return {
    active: status === "active" || status === "trialing",
    status,
    cancelAtPeriodEnd: stored?.cancelAtPeriodEnd ?? false,
    currentPeriodEnd: stored?.currentPeriodEnd ?? memoryRow?.currentPeriodEnd ?? null,
    ...skyPlusPublicConfig(),
  };
}

export async function createSkyPlusCheckout(input: { userId: number; email?: string | null; origin?: string | null }) {
  const stripe = stripeClient();
  if (!stripe) {
    return {
      success: false as const,
      message: shopStripeMode(process.env.STRIPE_SECRET_KEY) === "blocked-live"
        ? "Live Stripe keys are blocked. Sky Plus checkout accepts TEST mode only."
        : "Stripe TEST checkout is not configured. Sky Plus stays fail-closed.",
    };
  }
  const origin = (input.origin || process.env.PUBLIC_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: input.email || undefined,
    success_url: `${origin}/plus?status=success`,
    cancel_url: `${origin}/plus?status=cancel`,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: SKY_PLUS_PRICE_CENTS,
          recurring: { interval: "month" },
          product_data: { name: "Sky Plus (TEST)", description: "Higher HOPE budget, premium badge, paid-course hooks. Cancel anytime." },
        },
      },
    ],
    metadata: { kind: "sky-plus", userId: String(input.userId) },
    subscription_data: { metadata: { kind: "sky-plus", userId: String(input.userId) } },
  });
  return { success: true as const, url: session.url, sessionId: session.id };
}

export async function cancelSkyPlus(userId: number) {
  const status = await getSkyPlusStatus(userId);
  const stripe = stripeClient();
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(skyPlusSubscriptions).where(eq(skyPlusSubscriptions.userId, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (stripe && stored?.stripeSubscriptionId) {
    await stripe.subscriptions.update(stored.stripeSubscriptionId, { cancel_at_period_end: true });
  }
  memory.set(userId, {
    status: status.active ? "active" : "canceled",
    stripeCustomerId: stored?.stripeCustomerId ?? null,
    stripeSubscriptionId: stored?.stripeSubscriptionId ?? null,
    currentPeriodEnd: stored?.currentPeriodEnd ?? null,
  });
  await withDb(async (db) => {
    await db.update(skyPlusSubscriptions).set({ cancelAtPeriodEnd: true, updatedAt: Date.now() }).where(eq(skyPlusSubscriptions.userId, userId));
    return true;
  }, false);
  return { success: true, message: "Sky Plus will cancel at the end of the current TEST period." };
}

export async function applySkyPlusStripeEvent(event: { type: string; data: { object: any } }) {
  const object = event.data.object ?? {};
  const userId = Number(object.metadata?.userId ?? object.subscription_details?.metadata?.userId ?? 0);
  if (!userId) return;
  if (event.type === "checkout.session.completed" && object.metadata?.kind === "sky-plus") {
    await upsertSkyPlus({
      userId,
      status: "active",
      stripeCustomerId: typeof object.customer === "string" ? object.customer : null,
      stripeSubscriptionId: typeof object.subscription === "string" ? object.subscription : null,
      currentPeriodEnd: null,
    });
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const metaUser = Number(object.metadata?.userId ?? 0);
    if (!metaUser) return;
    await upsertSkyPlus({
      userId: metaUser,
      status: event.type.endsWith("deleted") ? "canceled" : String(object.status ?? "active"),
      stripeCustomerId: typeof object.customer === "string" ? object.customer : null,
      stripeSubscriptionId: typeof object.id === "string" ? object.id : null,
      currentPeriodEnd: object.current_period_end ? Number(object.current_period_end) * 1000 : null,
      cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
    });
  }
}

async function upsertSkyPlus(input: {
  userId: number;
  status: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: number | null;
  cancelAtPeriodEnd?: boolean;
}) {
  memory.set(input.userId, input);
  await withDb(async (db) => {
    await db.insert(skyPlusSubscriptions).values({
      userId: input.userId,
      status: input.status,
      stripeCustomerId: input.stripeCustomerId,
      stripeSubscriptionId: input.stripeSubscriptionId,
      currentPeriodEnd: input.currentPeriodEnd,
      cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }).onDuplicateKeyUpdate({
      set: {
        status: input.status,
        stripeCustomerId: input.stripeCustomerId,
        stripeSubscriptionId: input.stripeSubscriptionId,
        currentPeriodEnd: input.currentPeriodEnd,
        cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false,
        updatedAt: Date.now(),
      },
    });
    return true;
  }, false);
}
