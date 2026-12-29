import { describe, expect, it } from "vitest";
import {
  STREAK_VAULT_DAYS,
  applyComebackMultiplier,
  comebackMultiplier,
  vaultDayForStreak,
} from "@shared/sprint86";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { peekLoginStreak } from "./habit-loops-store";
import {
  claimStreakVault,
  getProfileTrophies,
  getReturnDigest,
  getSeasonLeaderboard,
  getStreakVault,
  rememberSprint86Handle,
} from "./sprint86-store";
import { habitLoginStreaks } from "../drizzle/schema-extended";
import { eq } from "drizzle-orm";

const stamp = Date.now() % 100000;
const userA = 860000 + stamp;
const userB = 870000 + stamp;

async function seedUser(id: number) {
  rememberSprint86Handle(id, `comeback${id}`);
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint86-${id}`, name: `sprint86-${id}`, username: `comeback${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

function createAuthContext(id: number): TrpcContext {
  return {
    user: {
      id,
      openId: `sprint86-${id}`,
      name: `sprint86-${id}`,
      role: "user",
      email: null,
    } as TrpcContext["user"],
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 86 comeback vault, weekly seasons, and return digest", () => {
  it("escalates days 1-7 and applies a capped comeback multiplier", () => {
    expect(STREAK_VAULT_DAYS).toHaveLength(7);
    expect(STREAK_VAULT_DAYS[6]?.sky444t).toBeGreaterThan(STREAK_VAULT_DAYS[0]?.sky444t ?? 0);
    expect(STREAK_VAULT_DAYS[6]?.charityXp).toBeGreaterThan(STREAK_VAULT_DAYS[0]?.charityXp ?? 0);
    expect(comebackMultiplier(1)).toBe(1);
    expect(comebackMultiplier(2)).toBe(1.25);
    expect(comebackMultiplier(4)).toBe(2);
    expect(comebackMultiplier(10)).toBe(2.5);
    expect(comebackMultiplier(4, true)).toBe(1);
    expect(applyComebackMultiplier(12, 1.25)).toBe(15);
    expect(vaultDayForStreak(8)).toBe(1);
  });

  it("lets guests preview the vault and digest without claiming balances", async () => {
    const guest = appRouter.createCaller(guestContext());
    const vault = await guest.sprint86.vault();
    expect(vault.signedIn).toBe(false);
    expect(vault.guestDemo).toBe(true);
    const digest = await guest.sprint86.digest();
    expect(digest.guestDemo).toBe(true);
    expect(digest.tips.amount).toBe(0);
    await expect(guest.sprint86.claimVault()).rejects.toThrow();
  });

  it("claims today's vault once and records charity XP", async () => {
    await seedUser(userA);
    await creditSandboxAmount(userA, 40, "sandboxStarterGrant", "sprint86-vault");
    const first = await claimStreakVault(userA);
    expect(first.success, "message" in first ? first.message : "").toBe(true);
    const second = await claimStreakVault(userA);
    expect(second.success).toBe(false);
    const vault = await getStreakVault(userA);
    expect(vault.signedIn).toBe(true);
    if (vault.signedIn) {
      expect(vault.claimedToday).toBe(true);
      expect(vault.shouldShowClaimModal).toBe(false);
      expect(vault.charityXp).toBeGreaterThan(0);
    }
  });

  it("applies a comeback multiplier after a missed day", async () => {
    await seedUser(userB);
    await getStreakVault(userB);
    const db = await getDb();
    if (db) {
      await db.update(habitLoginStreaks).set({ lastLoginDay: "2026-12-20", currentStreak: 3 }).where(eq(habitLoginStreaks.userId, userB));
    } else {
      const row = await peekLoginStreak(userB);
      row.lastLoginDay = "2026-12-20";
      row.currentStreak = 3;
    }
    const vault = await getStreakVault(userB);
    expect(vault.signedIn).toBe(true);
    if (vault.signedIn) {
      expect(vault.daysAway).toBeGreaterThan(1);
      expect(vault.comebackMultiplier).toBeGreaterThan(1);
    }
  });

  it("returns live season boards, profile trophies, and a signed-in digest", async () => {
    const season = await getSeasonLeaderboard("learners");
    expect(season.live).toBe(true);
    expect(season.tabs.map((tab) => tab.label)).toEqual(["Top Tipper", "Top Gamer", "Top Learner", "Top Charity Hero"]);
    const trophies = await getProfileTrophies(userA);
    expect(Array.isArray(trophies.trophies)).toBe(true);
    const digest = await getReturnDigest(userA);
    expect(digest.signedIn).toBe(true);
    expect(digest.headline).toBe("While you were away");
    const caller = appRouter.createCaller(createAuthContext(userA));
    const freeze = await caller.sprint86.buyFreeze();
    expect(typeof freeze.success).toBe("boolean");
  });
});
