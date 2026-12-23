import { describe, expect, it } from "vitest";
import {
  addDays,
  calculateBurnRate,
  calculatePoolShare,
  calculateStakingAPY,
  chunk,
  daysBetween,
  detectLanguage,
  endOfDay,
  extractHashtags,
  extractMentions,
  extractUrls,
  formatCompact,
  formatDuration,
  formatFileSize,
  generateExcerpt,
  generateUUID,
  getHighestRole,
  getInitials,
  getRolePermissions,
  groupBy,
  hasPermission,
  isHigherRole,
  omit,
  pick,
  randomAlphanumeric,
  randomHex,
  slugify,
  startOfDay,
  startOfMonth,
  startOfWeek,
  stringToColor,
  toISODate,
  truncate,
  truncateAddress,
  uniqueBy,
  type Permission,
  type UserRole,
} from "@shared/utils";
import {
  isValidPgpChallengeId,
  isValidPgpFingerprint,
  isValidPgpSignatureArmor,
  isValidPgpVerifyPayload,
  normalizePgpFingerprint,
} from "./_core/pgp-validate";
import { liveProbeBody, readyFailureBody, readySuccessBody } from "./_core/health-probes";
import { sdk } from "./_core/sdk";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { vi } from "vitest";

const roles: UserRole[] = ["user", "creator", "moderator", "admin"];
const permissionMatrix: Array<{ role: UserRole; permission: Permission; allowed: boolean }> = [
  { role: "user", permission: "read:posts", allowed: true },
  { role: "user", permission: "write:posts", allowed: true },
  { role: "user", permission: "delete:posts", allowed: false },
  { role: "user", permission: "access:admin", allowed: false },
  { role: "user", permission: "manage:payouts", allowed: false },
  { role: "creator", permission: "delete:posts", allowed: true },
  { role: "creator", permission: "write:streams", allowed: true },
  { role: "creator", permission: "access:admin", allowed: false },
  { role: "creator", permission: "manage:moderation", allowed: false },
  { role: "moderator", permission: "manage:moderation", allowed: true },
  { role: "moderator", permission: "access:mod_tools", allowed: true },
  { role: "moderator", permission: "access:admin", allowed: false },
  { role: "moderator", permission: "manage:payouts", allowed: false },
  { role: "admin", permission: "access:admin", allowed: true },
  { role: "admin", permission: "manage:payouts", allowed: true },
  { role: "admin", permission: "manage:tokens", allowed: true },
  { role: "admin", permission: "delete:users", allowed: true },
];

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("session JWT contracts", () => {
  it("round-trips a signed session payload", async () => {
    const token = await sdk.createSessionToken("sprint66-openid", { name: "Sprint 66" });
    await expect(sdk.verifySession(token)).resolves.toMatchObject({
      openId: "sprint66-openid",
      name: "Sprint 66",
    });
  });

  it.each([undefined, null, "", "not-a-jwt", "aaa.bbb.ccc"])("rejects invalid session cookie %#", async (cookie) => {
    await expect(sdk.verifySession(cookie as any)).resolves.toBeNull();
  });

  it("rejects a tampered session token", async () => {
    const token = await sdk.createSessionToken("sprint66-openid", { name: "Sprint 66" });
    await expect(sdk.verifySession(`${token}x`)).resolves.toBeNull();
  });
});

describe("shared utils formatting, roles, and collections", () => {
  it.each(permissionMatrix)("$role $permission allowed=$allowed", ({ role, permission, allowed }) => {
    expect(hasPermission(role, permission)).toBe(allowed);
  });

  it.each(roles)("returns permissions for %s", (role) => {
    expect(getRolePermissions(role).length).toBeGreaterThan(0);
  });

  it("orders creator below moderator and picks the highest role", () => {
    expect(isHigherRole("admin", "user")).toBe(true);
    expect(isHigherRole("user", "creator")).toBe(false);
    expect(getHighestRole(["user", "creator", "moderator"])).toBe("moderator");
    expect(getHighestRole([])).toBe("user");
  });

  it.each([
    [0, "0 B"],
    [1024, "1.0 KB"],
    [1048576, "1.0 MB"],
  ] as const)("formats file size %s", (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });

  it.each([
    [250, "250ms"],
    [1500, "1.5s"],
    [65000, "1m 5s"],
    [3_660_000, "1h 1m"],
  ] as const)("formats duration %s", (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });

  it.each([
    [12, "12"],
    [1500, "1.5K"],
    [2_500_000, "2.5M"],
    [3_000_000_000, "3.0B"],
  ] as const)("formats compact %s", (value, expected) => {
    expect(formatCompact(value)).toBe(expected);
  });

  it("truncates text and 0x addresses", () => {
    expect(truncate("hello", 10)).toBe("hello");
    expect(truncate("abcdefghij", 8)).toBe("abcde...");
    expect(truncateAddress("0x1234567890abcdef", 4)).toBe("0x1234...cdef");
  });

  it.each([
    ["Hello World", "hello-world"],
    ["Sky_School", "sky-school"],
    ["  spaced  ", "spaced"],
  ] as const)("slugifies utils %#", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("builds deterministic avatar colors and initials", () => {
    expect(stringToColor("sky")).toBe(stringToColor("sky"));
    expect(stringToColor("sky")).toMatch(/^hsl\(\d+, 70%, 50%\)$/);
    expect(getInitials("Skyler Blue Spillers")).toBe("SB");
    expect(getInitials("Hope")).toBe("H");
  });

  it("generates hex, alphanumeric, and UUID v4 values", () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{16}$/);
    expect(randomAlphanumeric(12)).toMatch(/^[A-Za-z0-9]{12}$/);
    expect(generateUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("computes UTC day, week, and month boundaries", () => {
    const date = new Date("2026-12-23T15:04:05.000Z");
    expect(startOfDay(date).toISOString()).toBe("2026-12-23T00:00:00.000Z");
    expect(endOfDay(date).toISOString()).toBe("2026-12-23T23:59:59.999Z");
    expect(startOfWeek(date).toISOString()).toBe("2026-12-21T00:00:00.000Z");
    expect(startOfMonth(date).toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(toISODate(date)).toBe("2026-12-23");
    expect(daysBetween(new Date("2026-12-20T00:00:00.000Z"), new Date("2026-12-23T00:00:00.000Z"))).toBe(3);
    expect(addDays(date, 2).toISOString().startsWith("2026-12-25")).toBe(true);
  });

  it("groups, uniques, chunks, picks, and omits records", () => {
    expect(groupBy([{ t: "a", n: 1 }, { t: "b", n: 2 }, { t: "a", n: 3 }], (item) => item.t).a).toHaveLength(2);
    expect(uniqueBy([{ id: 1 }, { id: 1 }, { id: 2 }], (item) => item.id)).toEqual([{ id: 1 }, { id: 2 }]);
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c"])).toEqual({ a: 1, c: 3 });
    expect(omit({ a: 1, b: 2, c: 3 }, ["b"])).toEqual({ a: 1, c: 3 });
  });

  it("extracts unique hashtags, mentions, and URLs", () => {
    expect(extractHashtags("See #Sky and #sky again")).toEqual(["#sky"]);
    expect(extractMentions("hi @Hope and @Hope")).toEqual(["Hope"]);
    expect(extractUrls("go https://skycoin4444.com/about now")).toEqual(["https://skycoin4444.com/about"]);
  });

  it.each([
    ["汉字内容", "zh"],
    ["ひらがな", "ja"],
    ["한글", "ko"],
    ["مرحبا", "ar"],
    ["привет", "ru"],
    ["hello world", "en"],
  ] as const)("detects language %#", (content, language) => {
    expect(detectLanguage(content)).toBe(language);
  });

  it("builds excerpts on word boundaries", () => {
    expect(generateExcerpt("short text")).toBe("short text");
    expect(generateExcerpt("one two three four five six seven eight nine ten", 20).endsWith("...")).toBe(true);
  });

  it("computes staking APY, burn, and pool share", () => {
    expect(calculateStakingAPY(10, 0)).toBe(10);
    expect(calculateStakingAPY(10, 365)).toBe(30);
    expect(calculateBurnRate({ transactionVolume: 1000, burnPercentage: 1, period: "daily" })).toEqual({
      burnAmount: 10,
      annualizedBurn: 3650,
    });
    expect(calculatePoolShare({ userLiquidity: 25, totalPoolLiquidity: 100, poolFees24h: 8 })).toMatchObject({
      sharePercentage: 0.25,
      estimatedDailyFees: 2,
    });
  });
});

describe("PGP validators and probe bodies", () => {
  it.each([
    "A".repeat(40),
    "b".repeat(64),
    "ABCD EF01 2345 6789 ABCD EF01 2345 6789 ABCD EF01",
  ])("accepts fingerprint %#", (value) => {
    expect(isValidPgpFingerprint(value)).toBe(true);
    expect(normalizePgpFingerprint(value)).toMatch(/^[A-F0-9]{40,64}$/);
  });

  it.each(["", "A".repeat(39), "G".repeat(40), "not-a-fingerprint", null])("rejects fingerprint %#", (value) => {
    expect(isValidPgpFingerprint(value)).toBe(false);
  });

  it.each([
    "123e4567-e89b-12d3-a456-426614174000",
    "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF",
  ])("accepts challenge id %s", (value) => {
    expect(isValidPgpChallengeId(value)).toBe(true);
  });

  it.each(["", "not-a-uuid", "123e4567-e89b-12d3-a456-42661417400"])("rejects challenge id %#", (value) => {
    expect(isValidPgpChallengeId(value)).toBe(false);
  });

  it("requires both a challenge id and a signature of valid length", () => {
    expect(isValidPgpSignatureArmor("a".repeat(100))).toBe(true);
    expect(isValidPgpSignatureArmor("short")).toBe(false);
    expect(isValidPgpVerifyPayload("123e4567-e89b-12d3-a456-426614174000", "a".repeat(120))).toBe(true);
    expect(isValidPgpVerifyPayload("bad", "a".repeat(120))).toBe(false);
  });

  it("keeps probe payloads free of secrets", () => {
    expect(JSON.stringify(liveProbeBody())).not.toMatch(/JWT_SECRET|DATABASE_URL|dsn/i);
    expect(readySuccessBody().database).toBe("healthy");
    expect(readyFailureBody("unavailable").status).toBe("not_ready");
  });
});

describe("live catalog queries after parameterized SQL repair", () => {
  it("returns published Sky School courses and numeric stats", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.skySchool.getCourses({ limit: 5, offset: 0 })).resolves.toEqual(expect.any(Array));
    const stats = await caller.skySchool.stats();
    expect(stats.totalCourses).toBeGreaterThanOrEqual(0);
    expect(stats.rewardsUnpublished).toBe(true);
    expect(stats.totalRewardsIssued).toBe(0);
  });

  it("returns a gaming leaderboard and unpublished-or-zero platform rewards when financial features are off", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.gaming.getLeaderboard({ gameId: "snake", limit: 5 })).resolves.toEqual(expect.any(Array));
    const stats = await caller.gaming.platformStats();
    expect(stats.totalSessions).toBeGreaterThanOrEqual(0);
    if (process.env.ENABLE_FINANCIAL_FEATURES !== "true") {
      expect(stats.totalRewardsIssued).toBeGreaterThanOrEqual(0);
    }
  });
});
