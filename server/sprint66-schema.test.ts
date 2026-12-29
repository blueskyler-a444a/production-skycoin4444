import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { areUsersBlocked, getCampaignImpact } from "./db";
import { EMPTY_CAMPAIGN_IMPACT } from "@shared/charity-impact";

const drizzleDir = resolve(import.meta.dirname, "../drizzle");
const journal = JSON.parse(readFileSync(resolve(drizzleDir, "meta/_journal.json"), "utf8")) as {
  version: string;
  dialect: string;
  entries: Array<{ idx: number; tag: string; breakpoints: boolean }>;
};

const criticalTables = [
  "users",
  "pgp_identities",
  "pgp_login_challenges",
  "posts",
  "comments",
  "user_blocks",
  "direct_messages",
  "charity_campaigns",
  "charity_donations",
  "hope_ai_chat_history",
  "sky_school_courses",
  "sky_school_enrollments",
  "game_sessions",
  "game_leaderboard_entries",
  "wallets",
  "token_balances",
  "transactions",
  "content_reports",
  "moderation_appeals",
  "marketplace_suppliers",
];

function migrationSqlFiles() {
  return readdirSync(drizzleDir).filter((name) => /^\d{4}_.+\.sql$/.test(name)).sort();
}

describe("journaled migration integrity", () => {
  it("uses the MySQL dialect and sequential journal indexes", () => {
    expect(journal.dialect).toBe("mysql");
    expect(journal.entries.map((entry) => entry.idx)).toEqual([...Array(journal.entries.length).keys()]);
    expect(journal.entries[35]?.tag).toBe("0036_sprint89_guest_play_blackjack");
    expect(journal.entries[36]?.tag).toBe("0037_sprint90_email_login");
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
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[53]?.tag).toBe("0058_sprint95_friends_chat_calls");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[52]?.tag).toBe("0057_sprint106_token_features");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
    expect(journal.entries[51]?.tag).toBe("0054_sprint103_ecosystem");
    expect(journal.entries[50]?.tag).toBe("0056_sprint105_hope_onboarding");
  });

  it.each(journal.entries)("keeps $tag journaled with a non-destructive SQL file", (entry) => {
    const sqlPath = resolve(drizzleDir, `${entry.tag}.sql`);
    expect(existsSync(sqlPath)).toBe(true);
    const body = readFileSync(sqlPath, "utf8");
    expect(body.trim().length).toBeGreaterThan(20);
    expect(body).not.toMatch(/DROP DATABASE/i);
    expect(body).not.toMatch(/DROP SCHEMA/i);
    expect(entry.breakpoints).toBe(true);
  });

  it("keeps every numbered SQL migration represented in the journal", () => {
    const files = migrationSqlFiles();
    expect(files).toHaveLength(journal.entries.length);
    expect([...files].sort()).toEqual([...journal.entries.map((entry) => `${entry.tag}.sql`)].sort());
  });

  it("keeps PGP identity tables in the 0008 migration", () => {
    const body = readFileSync(resolve(drizzleDir, "0008_pgp_identity_auth.sql"), "utf8");
    expect(body).toMatch(/pgp_identities/);
    expect(body).toMatch(/pgp_login_challenges/);
    expect(body).not.toMatch(/DROP TABLE/i);
  });

  it("keeps supplier submission migration 0014 breakpoint-delimited", () => {
    const body = readFileSync(resolve(drizzleDir, "0014_supplier_product_submissions.sql"), "utf8");
    expect(body).toContain("--> statement-breakpoint");
    expect(body).toMatch(/ALTER TABLE `dhgateProducts`/);
    expect(body).toMatch(/supplier_id/);
  });
});

describe("live database schema and fail-closed reads", () => {
  it("connects to MariaDB and answers SELECT 1", async () => {
    const db = await getDb();
    expect(db).toBeTruthy();
    const result = await db!.execute(sql`SELECT 1 AS ok`);
    const rows = Array.isArray(result) ? result[0] : result;
    expect(JSON.stringify(rows)).toMatch(/1/);
  });

  it.each(criticalTables)("has migrated table %s", async (table) => {
    const db = await getDb();
    expect(db).toBeTruthy();
    const result = await db!.execute(sql.raw(`SHOW TABLES LIKE '${table}'`));
    expect(JSON.stringify(result)).toContain(table);
  });

  it("records applied drizzle migrations through 0014", async () => {
    const db = await getDb();
    expect(db).toBeTruthy();
    const result = await db!.execute(sql`SELECT COUNT(*) AS n FROM __drizzle_migrations`);
    const serialized = JSON.stringify(result);
    const match = serialized.match(/"n":(\d+)/) || serialized.match(/n: (\d+)/);
    const count = match ? Number(match[1]) : Number.NaN;
    expect(count).toBeGreaterThanOrEqual(15);
  });

  it("treats a missing charity campaign as empty impact", async () => {
    await expect(getCampaignImpact(9_999_999)).resolves.toEqual(EMPTY_CAMPAIGN_IMPACT);
  });

  it("returns false for a block check between unused user ids", async () => {
    await expect(areUsersBlocked(9_000_001, 9_000_002)).resolves.toBe(false);
  });

  it("re-reads the users table without changing the schema", async () => {
    const db = await getDb();
    const first = await db!.execute(sql`SELECT COUNT(*) AS n FROM users`);
    const second = await db!.execute(sql`SELECT COUNT(*) AS n FROM users`);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    const columns = await db!.execute(sql`SHOW COLUMNS FROM users`);
    expect(JSON.stringify(columns)).toMatch(/openId|open_id/i);
  });
});
