import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { publicRuntimeConfig } from "./_core/runtime-config";
import { assertSafeCronExpression } from "./_core/cron-expression";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 64,
    openId: "sprint64-user",
    email: "sprint64@example.com",
    name: "Sprint 64 User",
    loginMethod: "pgp",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const journal = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../drizzle/meta/_journal.json"), "utf8"),
) as { entries: Array<{ idx: number; tag: string; breakpoints: boolean }> };

describe("Sprint 64 admin and honesty contracts", () => {
  it("keeps school course seeding admin-only", async () => {
    const userCaller = appRouter.createCaller(createAuthContext({ role: "user" }));
    const anonCaller = appRouter.createCaller(createPublicContext());
    await expect(userCaller.skySchool.seedCourses()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonCaller.skySchool.seedCourses()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("keeps translation cache controls admin-only and unpublished", async () => {
    const userCaller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(userCaller.translation.clearCache()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(userCaller.translation.getCacheStats()).rejects.toMatchObject({ code: "FORBIDDEN" });

    const adminCaller = appRouter.createCaller(createAuthContext({ role: "admin" }));
    await expect(adminCaller.translation.getCacheStats()).resolves.toMatchObject({
      cacheHitRate: "Unpublished",
      avgResponseTime: "Unpublished",
    });
  });

  it("does not invent school token rewards from certificate counts", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.skySchool.stats()).resolves.toMatchObject({
      totalRewardsIssued: 0,
      rewardsUnpublished: true,
    });
  });

  it("keeps leftover financial mutations fail-closed", async () => {
    const userCaller = appRouter.createCaller(createAuthContext());
    const adminCaller = appRouter.createCaller(createAuthContext({ role: "admin" }));
    await expect(
      userCaller.enterprise.economy.mint({ token: "SKY444", userId: 64, amount: 1, reason: "preview" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      adminCaller.enterprise.economy.mint({ token: "SKY444", userId: 64, amount: 1, reason: "preview" }),
    ).resolves.toMatchObject({ success: false });
    await expect(userCaller.gamefi.claimDailyReward()).resolves.toMatchObject({ success: false });
  });

  it("keeps runtime Sentry config disabled without a DSN", () => {
    expect(publicRuntimeConfig({})).toEqual({ sentryEnabled: false, sentryIngestOrigin: null });
  });

  it("still rejects unbounded cron strings used in DoS advisories", () => {
    expect(() => assertSafeCronExpression(`0 ${"*,".repeat(20)}* * * *`)).toThrow();
    expect(() => assertSafeCronExpression("0 0 */0 * * *")).toThrow();
  });
});

const adminQueries: Array<{
  name: string;
  call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
}> = [
  { name: "admin.stats", call: (caller) => caller.admin.stats() },
  { name: "admin.fraudAlerts", call: (caller) => caller.admin.fraudAlerts() },
  { name: "admin.pendingPayouts", call: (caller) => caller.admin.pendingPayouts() },
  { name: "admin.analyticsOverview", call: (caller) => caller.admin.analyticsOverview() },
  { name: "admin.realtimeMetrics", call: (caller) => caller.admin.realtimeMetrics() },
  { name: "moderation.logs", call: (caller) => caller.moderation.logs() },
  { name: "moderation.operationalStatus", call: (caller) => caller.moderation.operationalStatus() },
  { name: "moderation.stats", call: (caller) => caller.moderation.stats() },
  { name: "moderation.fraudAlerts", call: (caller) => caller.moderation.fraudAlerts() },
  { name: "analytics.platform", call: (caller) => caller.analytics.platform() },
  { name: "analytics.userBehavior", call: (caller) => caller.analytics.userBehavior() },
  { name: "analytics.retention", call: (caller) => caller.analytics.retention() },
  { name: "analytics.funnel", call: (caller) => caller.analytics.funnel() },
  { name: "analytics.realtime", call: (caller) => caller.analytics.realtime() },
  { name: "analytics.fraud", call: (caller) => caller.analytics.fraud() },
  { name: "trustSafety.getModerationRules", call: (caller) => caller.trustSafety.getModerationRules() },
  { name: "trustSafety.getRateLimitStats", call: (caller) => caller.trustSafety.getRateLimitStats() },
  { name: "trustSafety.getAuditLog", call: (caller) => caller.trustSafety.getAuditLog({ limit: 10 }) },
  { name: "skySchool.seedCourses", call: (caller) => caller.skySchool.seedCourses() },
  { name: "translation.getCacheStats", call: (caller) => caller.translation.getCacheStats() },
  { name: "aiPersonas.runCycle", call: (caller) => caller.aiPersonas.runCycle({ count: 1 }) },
  { name: "aiPersonas.seedIfEmpty", call: (caller) => caller.aiPersonas.seedIfEmpty() },
  { name: "algorithm.analyzeFraud", call: (caller) => caller.algorithm.analyzeFraud({ targetUserId: "64" }) },
  { name: "algorithm.getRunningTests", call: (caller) => caller.algorithm.getRunningTests() },
];

describe("Sprint 64 admin procedure guards", () => {
  it.each(adminQueries)("rejects ordinary users from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(call(caller)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it.each(adminQueries)("rejects anonymous callers from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(call(caller)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("journaled migrations 0000-0053", () => {
  it("records sequential journal entries through the latest migration", () => {
    expect(journal.entries).toHaveLength(56);
    expect(journal.entries.map((entry) => entry.idx)).toEqual([...Array(56).keys()]);
  });

  it.each(journal.entries)("journals $tag with a matching SQL file", (entry) => {
    const sqlPath = resolve(import.meta.dirname, `../drizzle/${entry.tag}.sql`);
    expect(entry.breakpoints).toBe(true);
    expect(existsSync(sqlPath)).toBe(true);
    const sql = readFileSync(sqlPath, "utf8");
    expect(sql.trim().length).toBeGreaterThan(20);
    expect(sql).not.toMatch(/DROP DATABASE/i);
  });

  it("keeps supplier workflow migrations 0013 and 0014 journaled before later ecosystem migrations", () => {
    expect(journal.entries[13]?.tag).toBe("0013_marketplace_supplier_workflow");
    expect(journal.entries[14]?.tag).toBe("0014_supplier_product_submissions");
    expect(journal.entries[19]?.tag).toBe("0019_economy_profitability_model");
    expect(journal.entries[20]?.tag).toBe("0020_engagement_fun_sprint");
    expect(journal.entries[21]?.tag).toBe("0021_pgp_decrypt_darkweb_admin");
    expect(journal.entries[22]?.tag).toBe("0022_dropship_token_store_ai_metering");
    expect(journal.entries[23]?.tag).toBe("0024_universal_tips_dating_calling");
    expect(journal.entries[24]?.tag).toBe("0025_skypulse_autopost_engine");
    expect(journal.entries[25]?.tag).toBe("0026_litty_smokers_lounge_board");
    expect(journal.entries[26]?.tag).toBe("0027_sprint75_pwa_push_starter_quests");
    expect(journal.entries[27]?.tag).toBe("0028_sprint76_habit_loops_leaderboards");
    expect(journal.entries[28]?.tag).toBe("0029_sprint77_good_karma_mistake_jar");
    expect(journal.entries[29]?.tag).toBe("0030_sprint81_arcade_messaging2_skyschool_viral");
    expect(journal.entries[30]?.tag).toBe("0031_sprint79_hangouts_reels_jukebox_vip");
    expect(journal.entries[31]?.tag).toBe("0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs");
    expect(journal.entries[32]?.tag).toBe("0033_sprint82_squads_chests_bounties_impact_map");
    expect(journal.entries[33]?.tag).toBe("0034_referrals_notifications_zaps");
    expect(journal.entries[34]?.tag).toBe("0035_sprint83_flash_drops_hope_modes_studio");
    expect(journal.entries[35]?.tag).toBe("0036_sprint89_guest_play_blackjack");
    expect(journal.entries[36]?.tag).toBe("0037_sprint90_email_login");
    expect(journal.entries[37]?.tag).toBe("0038_sprint86_comeback_seasons_digest");
    expect(journal.entries[38]?.tag).toBe("0049_sprint99_family_easter_eggs");
    expect(journal.entries[39]?.tag).toBe("0048_sprint98_charity_full_circle");
    expect(journal.entries[40]?.tag).toBe("0044_sprint94_super_shop_checkout");
    expect(journal.entries[41]?.tag).toBe("0046_sprint96_community_voting");
    expect(journal.entries[42]?.tag).toBe("0047_sprint97_trump_doge_hub");
    expect(journal.entries[43]?.tag).toBe("0052_image_upload_fallback");
    expect(journal.entries[44]?.tag).toBe("0050_sprint100_living_feed_charity_bot");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[53]?.tag).toBe("0058_sprint95_friends_chat_calls");
    expect(journal.entries[54]?.tag).toBe("0059_sky_school_2_missing_areas");
    expect(journal.entries[55]?.tag).toBe("0060_second_pass_schema_catchup");
    expect(journal.entries.at(-1)?.tag).toBe("0060_second_pass_schema_catchup");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[53]?.tag).toBe("0058_sprint95_friends_chat_calls");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[49]?.tag).toBe("0055_sprint104_foundation");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[48]?.tag).toBe("0053_sprint102_trade_room");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[47]?.tag).toBe("0051_sprint101_shop_photos_originals");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    expect(journal.entries[46]?.tag).toBe("0045_sprint95_messaging_calling");
    expect(journal.entries[45]?.tag).toBe("0040_sprint92_casual_play");
    const latest = readFileSync(resolve(import.meta.dirname, "../drizzle/0014_supplier_product_submissions.sql"), "utf8");
    expect(latest).toContain("--> statement-breakpoint");
  });
});
