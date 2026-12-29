import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { easterEggConfig, easterEggUnlocks } from "../drizzle/schema-extended";
import {
  DEFAULT_EASTER_EGGS,
  EASTER_EGG_DEFAULT_BADGE,
  EASTER_EGG_KEYS,
  containsPersonalContact,
  containsPrivateFamilyDetail,
  isEasterEggKey,
  normalizeEggColor,
  publicEasterEggCopy,
  stripPersonalContact,
  type EasterEggKey,
} from "@shared/sprint80";
import { debitSky444t } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits } from "./universal-tips-store";
import { economyRevenueLedger } from "../drizzle/schema-extended";

type ConfigRow = {
  eggKey: string;
  enabled: boolean;
  title: string;
  dedication: string;
  kidsNames: string | null;
  customNotes: string | null;
  badgeLabel: string;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
  updatedAt: Date;
};

type UnlockRow = { id: number; userId: number | null; eggKey: string; badgeLabel: string; createdAt: Date };

function colorsFor(eggKey: EasterEggKey, row?: Partial<ConfigRow> | null) {
  const defaults = DEFAULT_EASTER_EGGS[eggKey];
  return {
    colorPrimary: normalizeEggColor(row?.colorPrimary, defaults.colorPrimary),
    colorSecondary: normalizeEggColor(row?.colorSecondary, defaults.colorSecondary),
    colorAccent: normalizeEggColor(row?.colorAccent, defaults.colorAccent),
  };
}

function memoryRow(eggKey: EasterEggKey): ConfigRow {
  return { ...DEFAULT_EASTER_EGGS[eggKey], updatedAt: new Date() };
}

const memory = {
  nextUnlock: 1,
  config: new Map<string, ConfigRow>(EASTER_EGG_KEYS.map((key) => [key, memoryRow(key)])),
  unlocks: [] as UnlockRow[],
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

function defaultRow(eggKey: EasterEggKey): ConfigRow {
  return memoryRow(eggKey);
}

function hydrateRow(eggKey: EasterEggKey, row: Partial<ConfigRow> | null | undefined): ConfigRow {
  const defaults = defaultRow(eggKey);
  if (!row) return defaults;
  return {
    ...defaults,
    ...row,
    eggKey,
    kidsNames: row.kidsNames ?? defaults.kidsNames,
    customNotes: row.customNotes ?? defaults.customNotes,
    ...colorsFor(eggKey, row),
    updatedAt: row.updatedAt ?? new Date(),
  };
}

async function loadConfig(eggKey: EasterEggKey): Promise<ConfigRow> {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(easterEggConfig).where(eq(easterEggConfig.eggKey, eggKey)).limit(1);
    return row ?? null;
  }, null as ConfigRow | null);
  return hydrateRow(eggKey, dbRow ?? memory.config.get(eggKey) ?? defaultRow(eggKey));
}

function toPublic(row: ConfigRow) {
  const copy = publicEasterEggCopy({
    title: row.title,
    dedication: row.dedication,
    kidsNames: row.kidsNames,
    customNotes: row.customNotes,
  });
  const eggKey = isEasterEggKey(row.eggKey) ? row.eggKey : "kids";
  const colors = colorsFor(eggKey, row);
  return {
    eggKey: row.eggKey,
    enabled: row.enabled,
    title: copy.title,
    dedication: copy.dedication,
    kidsNames: copy.kidsNames,
    customNotes: copy.customNotes,
    badgeLabel: stripPersonalContact(row.badgeLabel).slice(0, 80),
    ...colors,
    contactRedacted: containsPersonalContact(`${row.title} ${row.dedication} ${row.kidsNames ?? ""} ${row.customNotes ?? ""}`),
  };
}

export async function resetEasterEggMemoryForTests() {
  memory.nextUnlock = 1;
  memory.unlocks = [];
  memory.config = new Map(EASTER_EGG_KEYS.map((key) => [key, memoryRow(key)]));
  await withDb(async (db) => {
    await db.delete(easterEggUnlocks);
    for (const egg of Object.values(DEFAULT_EASTER_EGGS)) {
      await db.insert(easterEggConfig).values({ ...egg, updatedAt: new Date() }).onDuplicateKeyUpdate({
        set: {
          enabled: egg.enabled,
          title: egg.title,
          dedication: egg.dedication,
          kidsNames: egg.kidsNames,
          customNotes: egg.customNotes,
          badgeLabel: egg.badgeLabel,
          colorPrimary: egg.colorPrimary,
          colorSecondary: egg.colorSecondary,
          colorAccent: egg.colorAccent,
        },
      });
    }
    return true;
  }, true);
}

export async function getPublicEasterEgg(eggKey: string) {
  if (!isEasterEggKey(eggKey)) return { success: false as const, message: "Unknown Easter egg." };
  const row = await loadConfig(eggKey);
  if (!row.enabled) return { success: false as const, disabled: true as const, message: "This Easter egg is turned off." };
  return { success: true as const, egg: toPublic(row) };
}

export async function listPublicEasterEggs() {
  const eggs = [];
  for (const key of EASTER_EGG_KEYS) {
    const row = await loadConfig(key);
    if (row.enabled) eggs.push(toPublic(row));
  }
  return eggs;
}

export async function listAdminEasterEggs() {
  const eggs = [];
  for (const key of EASTER_EGG_KEYS) {
    eggs.push(await loadConfig(key));
  }
  return eggs;
}

export async function updateEasterEgg(input: {
  eggKey: string;
  enabled?: boolean;
  title?: string;
  dedication?: string;
  kidsNames?: string | null;
  customNotes?: string | null;
  badgeLabel?: string;
  colorPrimary?: string;
  colorSecondary?: string;
  colorAccent?: string;
}) {
  if (!isEasterEggKey(input.eggKey)) return { success: false as const, message: "Unknown Easter egg." };
  const current = await loadConfig(input.eggKey);
  const defaults = DEFAULT_EASTER_EGGS[input.eggKey];
  const next: ConfigRow = {
    eggKey: input.eggKey,
    enabled: input.enabled ?? current.enabled,
    title: (input.title ?? current.title).trim().slice(0, 160),
    dedication: (input.dedication ?? current.dedication).trim().slice(0, 2000),
    kidsNames: input.kidsNames === undefined ? current.kidsNames : (input.kidsNames?.trim().slice(0, 240) || null),
    customNotes: input.customNotes === undefined ? current.customNotes : (input.customNotes?.trim().slice(0, 2000) || null),
    badgeLabel: (input.badgeLabel ?? current.badgeLabel).trim().slice(0, 80) || EASTER_EGG_DEFAULT_BADGE[input.eggKey],
    colorPrimary: normalizeEggColor(input.colorPrimary ?? current.colorPrimary, defaults.colorPrimary),
    colorSecondary: normalizeEggColor(input.colorSecondary ?? current.colorSecondary, defaults.colorSecondary),
    colorAccent: normalizeEggColor(input.colorAccent ?? current.colorAccent, defaults.colorAccent),
    updatedAt: new Date(),
  };
  const blob = `${next.title} ${next.dedication} ${next.kidsNames ?? ""} ${next.customNotes ?? ""} ${next.badgeLabel}`;
  if (containsPersonalContact(blob)) {
    return { success: false as const, message: "Easter egg copy cannot include emails, phone numbers, or street addresses." };
  }
  if (containsPrivateFamilyDetail(blob)) {
    return { success: false as const, message: "Easter egg copy cannot include surnames, ages, schools, locations, or photos." };
  }
  memory.config.set(input.eggKey, next);
  await withDb(async (db) => {
    await db.insert(easterEggConfig).values(next).onDuplicateKeyUpdate({
      set: {
        enabled: next.enabled,
        title: next.title,
        dedication: next.dedication,
        kidsNames: next.kidsNames,
        customNotes: next.customNotes,
        badgeLabel: next.badgeLabel,
        colorPrimary: next.colorPrimary,
        colorSecondary: next.colorSecondary,
        colorAccent: next.colorAccent,
      },
    });
    return true;
  }, true);
  return { success: true as const, egg: next };
}

export async function unlockEasterEgg(eggKey: string, userId?: number | null) {
  const egg = await getPublicEasterEgg(eggKey);
  if (!egg.success) return egg;
  const row: UnlockRow = {
    id: memory.nextUnlock++,
    userId: userId ?? null,
    eggKey,
    badgeLabel: egg.egg.badgeLabel,
    createdAt: new Date(),
  };
  memory.unlocks.unshift(row);
  await withDb(async (db) => {
    await db.insert(easterEggUnlocks).values({
      userId: row.userId,
      eggKey: row.eggKey,
      badgeLabel: row.badgeLabel,
    });
    return true;
  }, true);
  return { success: true as const, egg: egg.egg, badge: row.badgeLabel, unlocked: true as const };
}

export async function sendKayleeGoodKarma(userId: number, amount = 5) {
  const egg = await getPublicEasterEgg("kaylee");
  if (!egg.success) return egg;
  if (!Number.isInteger(amount) || amount < 1 || amount > 500) {
    return { success: false as const, message: "Good karma amount must be a whole SKY444T value from 1 to 500." };
  }
  await ensureSocialSandboxCredits(userId);
  const debit = await debitSky444t(userId, amount, "kayleeGoodKarma", "charity");
  if (!debit.success) return debit;
  await withDb(async (db) => {
    await db.insert(economyRevenueLedger).values({
      userId,
      stream: "easter-egg-good-karma",
      eventType: "kaylee-charity",
      grossAmount: amount,
      platformAmount: 0,
      charityAmount: amount,
      counterpartyAmount: 0,
      unit: "SKY444T",
      ref: "kaylee",
      sandbox: true,
    });
    return true;
  }, true);
  return {
    success: true as const,
    amount,
    charityAmount: amount,
    balance: debit.balance,
    message: "Good karma recorded as a sandbox Charity Impact contribution.",
  };
}
