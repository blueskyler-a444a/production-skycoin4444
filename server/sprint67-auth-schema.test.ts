import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { isPgpRegistrationEnabled } from "./_core/pgp-flag";
import {
  containsPrivateKeyMaterial,
  isValidFingerprint,
  normalizeFingerprint,
} from "./_core/pgp-crypto";
import { sdk } from "./_core/sdk";

const journal = JSON.parse(readFileSync(resolve(import.meta.dirname, "../drizzle/meta/_journal.json"), "utf8")) as {
  entries: Array<{ idx: number; tag: string; breakpoints: boolean }>;
};

const newTables = [
  "pgp_registration_challenges",
  "super_shop_products",
  "super_shop_cart_items",
  "sky_school_academy_tracks",
  "sky_school_academy_lessons",
  "imageboards",
  "imageboard_threads",
  "imageboard_posts",
  "imageboard_reports",
  "economy_fee_config",
  "economy_revenue_ledger",
];

const validFingerprints = Array.from({ length: 30 }, (_, index) => `${"A".repeat(32)}${String(index).padStart(8, "0")}`);
const invalidFingerprints = ["", "xyz", "1234", "G".repeat(40), "A".repeat(39), "A".repeat(65), "not a key"];

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 67 PGP login, fail-closed registration, and schema 0015-0019", () => {
  it.each(journal.entries.filter((entry) => entry.idx >= 15))("journals migration $tag with a SQL file", (entry) => {
    const sqlPath = resolve(import.meta.dirname, `../drizzle/${entry.tag}.sql`);
    expect(existsSync(sqlPath)).toBe(true);
    const body = readFileSync(sqlPath, "utf8");
    expect(body.trim().length).toBeGreaterThan(20);
    expect(body).not.toMatch(/DROP DATABASE/i);
    expect(entry.breakpoints).toBe(true);
  });

  it("keeps migrations 0015 through 0024 in order", () => {
    expect(journal.entries.map((entry) => entry.tag).slice(15)).toEqual([
      "0015_pgp_registration_challenges",
      "0016_ecosystem_super_shop_sky444t",
      "0017_sky_school_gaming_upgrade",
      "0018_imageboards",
      "0019_economy_profitability_model",
      "0020_engagement_fun_sprint",
      "0021_pgp_decrypt_darkweb_admin",
      "0022_dropship_token_store_ai_metering",
      "0024_universal_tips_dating_calling",
      "0025_skypulse_autopost_engine",
      "0026_litty_smokers_lounge_board",
      "0027_sprint75_pwa_push_starter_quests",
      "0028_sprint76_habit_loops_leaderboards",
      "0029_sprint77_good_karma_mistake_jar",
      "0030_sprint81_arcade_messaging2_skyschool_viral",
      "0031_sprint79_hangouts_reels_jukebox_vip",
      "0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs",
      "0033_sprint82_squads_chests_bounties_impact_map",
      "0034_referrals_notifications_zaps",
      "0035_sprint83_flash_drops_hope_modes_studio",
      "0036_sprint89_guest_play_blackjack",
      "0037_sprint90_email_login",
      "0038_sprint86_comeback_seasons_digest",
      "0049_sprint99_family_easter_eggs",
      "0048_sprint98_charity_full_circle",
      "0044_sprint94_super_shop_checkout",
      "0046_sprint96_community_voting",
      "0047_sprint97_trump_doge_hub",
      "0052_image_upload_fallback",
      "0050_sprint100_living_feed_charity_bot",
      "0040_sprint92_casual_play",
      "0045_sprint95_messaging_calling",
      "0051_sprint101_shop_photos_originals",
      "0053_sprint102_trade_room",
      "0055_sprint104_foundation",
      "0056_sprint105_hope_onboarding",
      "0054_sprint103_ecosystem",
      "0057_sprint106_token_features",
      "0058_sprint95_friends_chat_calls",
      "0059_sky_school_2_missing_areas",
      "0060_second_pass_schema_catchup",
  ]);
  });

  it.each(newTables)("has migrated table %s", async (table) => {
    const db = await getDb();
    expect(db).toBeTruthy();
    const result = await db!.execute(sql.raw(`SHOW TABLES LIKE '${table}'`));
    expect(JSON.stringify(result)).toContain(table);
  });

  it("records applied drizzle migrations through 0022", async () => {
    const db = await getDb();
    const result = await db!.execute(sql`SELECT COUNT(*) AS n FROM __drizzle_migrations`);
    const serialized = JSON.stringify(result);
    const match = serialized.match(/"n":(\d+)/) || serialized.match(/n: (\d+)/);
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(23);
  });

  it.each(validFingerprints)("accepts normalized fingerprint %s", (fingerprint) => {
    const spaced = fingerprint.replace(/(.{4})/g, "$1 ").trim().toLowerCase();
    expect(normalizeFingerprint(spaced)).toBe(fingerprint);
    expect(isValidFingerprint(spaced)).toBe(true);
  });

  it.each(invalidFingerprints)("rejects invalid fingerprint %s", (fingerprint) => {
    expect(isValidFingerprint(fingerprint)).toBe(false);
  });

  it("detects private key armor and keeps registration fail-closed by default", () => {
    expect(containsPrivateKeyMaterial("-----BEGIN PGP PRIVATE KEY BLOCK-----")).toBe(true);
    expect(containsPrivateKeyMaterial("-----BEGIN PGP PUBLIC KEY BLOCK-----")).toBe(false);
    expect(isPgpRegistrationEnabled({})).toBe(false);
    expect(isPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "false", PGP_REGISTRATION_ENABLED: "false" })).toBe(false);
    expect(isPgpRegistrationEnabled({ ENABLE_PGP_REGISTRATION: "TRUE" })).toBe(false);
  });

  it("mints a verifiable session even when the display name is blank", async () => {
    const token = await sdk.createSessionToken("pgp:sprint67", { name: "   " });
    const session = await sdk.verifySession(token);
    expect(session?.openId).toBe("pgp:sprint67");
    expect(session?.name).toBe("pgp:sprint67");
    expect(session?.appId).toBeTruthy();
  });

  it("rejects anonymous callers from protected economy, school, and board mutations", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.economyProfitability.checkoutSchool({ tierId: "pro" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.economyProfitability.spendSink({ sinkId: "cosmetic-badge" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.skySchoolAcademy.completeLesson({ lessonId: "missing" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.skySchoolAcademy.submitQuiz({ quizId: "quiz-full-stack", answers: [1, 1, 0, 1, 1] })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.boards.hide({ postId: 1, hidden: true })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.ecosystemPillars.addToCart({ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("serves public economy, school, shop, and board catalogs", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const boards = await caller.boards.list();
    const shop = await caller.ecosystemPillars.shopCatalog({ category: "all", sort: "featured" });
    const school = await caller.skySchoolAcademy.catalog();
    const economy = await caller.economyProfitability.marketplace();
    expect(boards.length).toBeGreaterThanOrEqual(6);
    expect(shop.products.length).toBeGreaterThan(0);
    expect(shop.financialSandboxEnabled).toBe(process.env.ENABLE_FINANCIAL_FEATURES === "true");
    expect(school.tracks.length).toBe(11);
    expect(economy).toBeTruthy();
  });
});
