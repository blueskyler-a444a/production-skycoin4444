import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  calculateBondingCurvePrice,
  calculateBurnImpact,
  calculateCirculatingSupply,
  calculateEarlyWithdrawalPenalty,
  calculateFDV,
  calculateFee,
  calculateImpermanentLoss,
  calculateLpTokensForDeposit,
  calculateMarketCap,
  calculatePurchaseReturn,
  calculateSaleReturn,
  calculateStakingRewards,
  calculateSwapOutput,
  calculateVestedAmount,
  getAllFeeStructures,
  getFeeStructure,
  SKY444_CONFIG,
  SKY444_DISTRIBUTION,
  type VestingSchedule,
} from "@shared/crypto-utils";
import { getDb } from "./db";

const feeTypes = ["transfer", "swap", "marketplace", "withdrawal", "subscription"] as const;

const schemaColumns: Array<{ table: string; column: string }> = [
  { table: "users", column: "openId" },
  { table: "users", column: "role" },
  { table: "pgp_identities", column: "fingerprint" },
  { table: "pgp_identities", column: "public_key" },
  { table: "pgp_login_challenges", column: "challenge" },
  { table: "pgp_login_challenges", column: "consumed_at" },
  { table: "posts", column: "content" },
  { table: "user_blocks", column: "blockerId" },
  { table: "direct_messages", column: "senderId" },
  { table: "charity_campaigns", column: "goalAmount" },
  { table: "sky_school_enrollments", column: "progress" },
  { table: "game_sessions", column: "reward_earned" },
  { table: "wallets", column: "userId" },
  { table: "content_reports", column: "status" },
  { table: "comments", column: "content" },
  { table: "follows", column: "followerId" },
  { table: "likes", column: "postId" },
  { table: "charity_donations", column: "amount" },
  { table: "hope_ai_chat_history", column: "userId" },
  { table: "sky_school_courses", column: "title" },
  { table: "game_leaderboard_entries", column: "score" },
  { table: "token_balances", column: "userId" },
  { table: "transactions", column: "amount" },
  { table: "moderation_appeals", column: "status" },
  { table: "marketplace_suppliers", column: "id" },
  { table: "notifications", column: "userId" },
];

describe("token economics and fee invariants", () => {
  it("keeps SKY444 supply figures internally consistent", () => {
    expect(SKY444_CONFIG.symbol).toBe("SKY444");
    expect(SKY444_CONFIG.circulatingSupply).toBeLessThan(SKY444_CONFIG.totalSupply);
    expect(SKY444_CONFIG.totalSupply).toBeLessThan(SKY444_CONFIG.maxSupply);
    expect(SKY444_DISTRIBUTION.reduce((sum, row) => sum + row.percentage, 0)).toBe(100);
  });

  it.each(SKY444_DISTRIBUTION)("allocates $category with a positive amount", (row) => {
    expect(row.amount).toBeGreaterThan(0);
    expect(row.percentage).toBeGreaterThan(0);
    expect(row.vestingMonths).toBeGreaterThanOrEqual(0);
  });

  it.each([
    [0, 100, 0.5, 0],
    [100, 50, 0, 0],
    [100, 50, 0.5, 1],
  ] as const)("bonding curve supply=%s reserve=%s ratio=%s", (supply, reserve, ratio, expected) => {
    expect(calculateBondingCurvePrice(supply, reserve, ratio)).toBe(expected);
  });

  it("returns zero purchase or sale proceeds for empty reserves", () => {
    expect(calculatePurchaseReturn(100, 0, 0.5, 10)).toBe(0);
    expect(calculateSaleReturn(0, 100, 0.5, 10)).toBe(0);
  });

  it("computes market cap and FDV from price and supply", () => {
    expect(calculateMarketCap(2, 100)).toBe(200);
    expect(calculateFDV(2, 150)).toBe(300);
  });

  it.each(["daily", "weekly", "monthly"] as const)("compounds staking rewards on a %s schedule", (frequency) => {
    const result = calculateStakingRewards(1000, 12, 365, frequency);
    expect(result.rewards).toBeGreaterThan(0);
    expect(result.totalValue).toBeGreaterThan(1000);
    expect(result.effectiveApy).toBeGreaterThan(12);
  });

  it("charges no early-withdrawal penalty after the lock completes", () => {
    expect(calculateEarlyWithdrawalPenalty(100, 30, 30, 10)).toEqual({
      penalty: 0,
      netAmount: 100,
      percentageComplete: 1,
    });
    const early = calculateEarlyWithdrawalPenalty(100, 0, 30, 10);
    expect(early.penalty).toBe(10);
    expect(early.netAmount).toBe(90);
  });

  it.each(feeTypes)("returns a bounded %s fee", (type) => {
    const structure = getFeeStructure(type);
    expect(structure).toBeTruthy();
    const fee = calculateFee(type, 1000, 0);
    expect(fee.fee).toBeGreaterThanOrEqual(structure!.minFee);
    expect(fee.fee).toBeLessThanOrEqual(structure!.maxFee);
    expect(fee.netAmount).toBe(1000 - fee.fee);
  });

  it("applies a volume discount on large transfer volume", () => {
    const standard = calculateFee("transfer", 1000, 0);
    const discounted = calculateFee("transfer", 1000, 1_000_000);
    expect(discounted.discount).toBeGreaterThan(standard.discount);
    expect(discounted.fee).toBeLessThan(standard.fee);
  });

  it("exposes every configured fee structure", () => {
    expect(Object.keys(getAllFeeStructures()).sort()).toEqual([...feeTypes].sort());
  });

  it("computes constant-product swap output below the spot reserve", () => {
    const swap = calculateSwapOutput(10, 1000, 1000, 0.3);
    expect(swap.outputAmount).toBeGreaterThan(0);
    expect(swap.outputAmount).toBeLessThan(10);
    expect(swap.fee).toBeCloseTo(0.03, 8);
    expect(swap.priceImpact).toBeGreaterThan(0);
  });

  it("mints LP tokens from the first deposit and later deposits", () => {
    const first = calculateLpTokensForDeposit(100, 100, 0, 0, 0);
    expect(first.lpTokens).toBe(100);
    const later = calculateLpTokensForDeposit(50, 50, 100, 100, 100);
    expect(later.lpTokens).toBe(50);
    expect(later.shareOfPool).toBeCloseTo(33.333, 2);
  });

  it("reports zero impermanent loss when price is unchanged", () => {
    expect(calculateImpermanentLoss(1).lossPercentage).toBeCloseTo(0, 8);
    expect(calculateImpermanentLoss(2).lossPercentage).toBeGreaterThan(0);
  });

  it("keeps circulating plus locked supply equal to the distribution total", () => {
    const atLaunch = calculateCirculatingSupply(SKY444_DISTRIBUTION, 0);
    const later = calculateCirculatingSupply(SKY444_DISTRIBUTION, 24);
    const total = SKY444_DISTRIBUTION.reduce((sum, row) => sum + row.amount, 0);
    expect(atLaunch.circulating + atLaunch.locked).toBe(total);
    expect(later.circulating).toBeGreaterThan(atLaunch.circulating);
    expect(later.percentCirculating).toBeGreaterThan(atLaunch.percentCirculating);
  });

  it("reduces supply and raises the theoretical price after a burn", () => {
    const impact = calculateBurnImpact(1000, 100, 2);
    expect(impact.newSupply).toBe(900);
    expect(impact.supplyReduction).toBe(10);
    expect(impact.newTheoreticalPrice).toBeGreaterThan(2);
  });
});

describe("vesting schedule boundaries", () => {
  const schedule: VestingSchedule = {
    id: "team",
    beneficiary: "sprint66",
    totalAmount: 1000,
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    cliffDays: 30,
    vestingDays: 120,
    releasedAmount: 0,
    schedule: "linear",
  };

  it("releases nothing before the cliff", () => {
    const result = calculateVestedAmount(schedule, new Date("2026-01-15T00:00:00.000Z"));
    expect(result.vestedAmount).toBe(0);
    expect(result.claimableAmount).toBe(0);
    expect(result.percentVested).toBe(0);
  });

  it("releases the full amount after vesting ends", () => {
    const result = calculateVestedAmount(schedule, new Date("2026-06-01T00:00:00.000Z"));
    expect(result.vestedAmount).toBe(1000);
    expect(result.unvestedAmount).toBe(0);
    expect(result.percentVested).toBe(100);
  });

  it.each(["linear", "monthly"] as const)("vests a partial %s schedule after the cliff", (kind) => {
    const result = calculateVestedAmount({ ...schedule, schedule: kind }, new Date("2026-03-15T00:00:00.000Z"));
    expect(result.vestedAmount).toBeGreaterThan(0);
    expect(result.vestedAmount).toBeLessThanOrEqual(1000);
    expect(result.percentVested).toBeGreaterThan(0);
  });

  it("holds quarterly vesting at zero until the first 90-day quarter completes", () => {
    const beforeQuarter = calculateVestedAmount(
      { ...schedule, schedule: "quarterly" },
      new Date("2026-03-15T00:00:00.000Z"),
    );
    expect(beforeQuarter.vestedAmount).toBe(0);
    const afterQuarter = calculateVestedAmount(
      { ...schedule, vestingDays: 210, schedule: "quarterly" },
      new Date("2026-05-15T00:00:00.000Z"),
    );
    expect(afterQuarter.vestedAmount).toBeGreaterThan(0);
  });
});

describe("live schema columns used by auth, school, charity, and messaging", () => {
  it.each(schemaColumns)("keeps $table.$column present", async ({ table, column }) => {
    const db = await getDb();
    expect(db).toBeTruthy();
    const result = await db!.execute(sql.raw(`SHOW COLUMNS FROM \`${table}\` LIKE '${column}'`));
    expect(JSON.stringify(result)).toContain(column);
  });

  it("keeps user_blocks lookups idempotent for unused ids", async () => {
    const db = await getDb();
    const first = await db!.execute(sql`SELECT COUNT(*) AS n FROM user_blocks WHERE blockerId = 9000001`);
    const second = await db!.execute(sql`SELECT COUNT(*) AS n FROM user_blocks WHERE blockerId = 9000001`);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });
});
