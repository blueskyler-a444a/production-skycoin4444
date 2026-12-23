import { describe, expect, it } from "vitest";
import {
  checkContentPolicies,
  formatCompactNumber,
  getMinimumRole,
  getPermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hashData,
  isHigherRole,
  parseHashtags,
  parseMentions,
  sanitizeString,
  slugify,
  truncate,
  truncateAddress,
  validateAmount,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePostContent,
  validateSchema,
  validateTokenAmount,
  validateUrl,
  validateUsername,
  validateWalletAddress,
  verifyIntegrity,
  type Permission,
  type Role,
} from "@shared/validation";
import { Validators } from "@shared/utils";

const validEmails = [
  "user@example.com",
  "first.last@skycoin4444.com",
  "a@b.co",
  "name+tag@example.org",
  "user_name@sub.domain.example",
  "123@example.com",
  "o'reilly@example.com",
];

const invalidEmails = [
  "",
  "   ",
  "plainaddress",
  "@missing-local.com",
  "missing-domain@",
  "user@",
  "user@localhost",
  "user@nodot",
  "user@@example.com",
  "user name@example.com",
  `${"a".repeat(250)}@example.com`,
  `${"a".repeat(65)}@example.com`,
];

const validUsernames = ["sky", "skyler_blue", "User_01", "abc", "A1_b2", "hope_ai_user"];
const invalidUsernames = [
  "",
  "ab",
  "a".repeat(31),
  "1starts",
  "_lead",
  "trail_",
  "double__under",
  "has space",
  "has-dash",
  "admin",
  "ADMIN",
  "moderator",
  "system",
  "root",
  "null",
  "api",
  "www",
];

const validPasswords = ["Skycoin1!", "CorrectHorse9#", "Aa1!aaaa", "Zx9$yyyy"];
const invalidPasswords = [
  "",
  "short1!",
  "nouppercase1!",
  "NOLOWERCASE1!",
  "NoNumber!!",
  "NoSpecial1",
  "password",
  "12345678",
  "qwerty",
  "letmein",
  "admin123",
  `${"A".repeat(129)}a1!`,
];

const roles: Role[] = ["guest", "user", "creator", "moderator", "admin", "superadmin"];
const rbacMatrix: Array<{ role: Role; permission: Permission; allowed: boolean }> = [
  { role: "guest", permission: "post:create", allowed: false },
  { role: "guest", permission: "dm:send", allowed: false },
  { role: "guest", permission: "admin:users", allowed: false },
  { role: "user", permission: "post:create", allowed: true },
  { role: "user", permission: "dm:send", allowed: true },
  { role: "user", permission: "wallet:view", allowed: true },
  { role: "user", permission: "wallet:withdraw", allowed: false },
  { role: "user", permission: "mod:ban", allowed: false },
  { role: "user", permission: "admin:users", allowed: false },
  { role: "user", permission: "stream:start", allowed: false },
  { role: "creator", permission: "stream:start", allowed: true },
  { role: "creator", permission: "wallet:withdraw", allowed: true },
  { role: "creator", permission: "payout:request", allowed: true },
  { role: "creator", permission: "payout:approve", allowed: false },
  { role: "creator", permission: "mod:ban", allowed: false },
  { role: "moderator", permission: "mod:ban", allowed: true },
  { role: "moderator", permission: "mod:review_reports", allowed: true },
  { role: "moderator", permission: "admin:users", allowed: false },
  { role: "moderator", permission: "payout:approve", allowed: false },
  { role: "admin", permission: "admin:users", allowed: true },
  { role: "admin", permission: "payout:approve", allowed: true },
  { role: "admin", permission: "admin:system", allowed: false },
  { role: "admin", permission: "admin:roles", allowed: false },
  { role: "superadmin", permission: "admin:system", allowed: true },
  { role: "superadmin", permission: "admin:roles", allowed: true },
  { role: "superadmin", permission: "mod:unban", allowed: true },
];

describe("shared validation sanitization and identity rules", () => {
  it.each(validEmails)("accepts email %s", (email) => {
    expect(validateEmail(email)).toEqual({ valid: true, errors: [] });
  });

  it.each(invalidEmails)("rejects email %#", (email) => {
    const result = validateEmail(email);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it.each(validUsernames)("accepts username %s", (username) => {
    expect(validateUsername(username).valid).toBe(true);
  });

  it.each(invalidUsernames)("rejects username %#", (username) => {
    expect(validateUsername(username).valid).toBe(false);
  });

  it.each([
    ["Sky Coin", true],
    ["A", true],
    ["", false],
    ["   ", false],
    [" leading", false],
    ["trailing ", false],
    ["two  spaces", false],
    ["bad<script>", false],
    ["has{brace}", false],
    ["x".repeat(51), false],
  ] as const)("validates display name %#", (name, valid) => {
    expect(validateDisplayName(name).valid).toBe(valid);
  });

  it.each(validPasswords)("accepts password %#", (password) => {
    expect(validatePassword(password).valid).toBe(true);
  });

  it.each(invalidPasswords)("rejects password %#", (password) => {
    expect(validatePassword(password).valid).toBe(false);
  });

  it.each([
    ["https://skycoin4444.com", true],
    ["http://localhost:3000/about", true],
    ["https://staging.skycoin4444.com/login", true],
    ["", false],
    ["not-a-url", false],
    ["javascript:alert(1)", false],
    ["ftp://example.com", false],
    ["https://evil.example", true],
  ] as const)("validates URL %#", (url, valid) => {
    expect(validateUrl(url).valid).toBe(valid);
  });

  it("requires HTTPS and an allowed domain when asked", () => {
    expect(validateUrl("http://skycoin4444.com", { requireHttps: true }).valid).toBe(false);
    expect(validateUrl("https://skycoin4444.com/about", { requireHttps: true, allowedDomains: ["skycoin4444.com"] }).valid).toBe(true);
    expect(validateUrl("https://evil.example", { allowedDomains: ["skycoin4444.com"] }).valid).toBe(false);
  });

  it.each([
    [1, true],
    ["2.5", true],
    [0, false],
    [-1, false],
    ["abc", false],
    [Number.NaN, false],
  ] as const)("validates token amount %#", (amount, valid) => {
    expect(validateTokenAmount(amount).valid).toBe(valid);
  });

  it("enforces token amount min, max, and decimal bounds", () => {
    expect(validateTokenAmount(0.5, { min: 1 }).valid).toBe(false);
    expect(validateTokenAmount(11, { max: 10 }).valid).toBe(false);
    expect(validateTokenAmount(1.234, { decimals: 2 }).valid).toBe(false);
    expect(validateTokenAmount(1.23, { decimals: 2 }).valid).toBe(true);
  });

  it.each([
    ["1BoatSLRHtKNngkdXEeobR76b53LETtpyT", true],
    ["bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq".slice(0, 42), true],
    ["", false],
    ["short", false],
    ["a".repeat(63), false],
    ["has spaces in address 1234567890", false],
    ["0x742d35Cc6634C0532925a3b844Bc454e4438f44e", true],
  ] as const)("validates wallet address %#", (address, valid) => {
    expect(validateWalletAddress(address).valid).toBe(valid);
  });

  it.each([
    ["Hello from Sky School", true],
    ["", false],
    ["   ", false],
    ["<script>alert(1)</script>", false],
    ["click onclick=alert(1)", false],
    ["javascript:alert(1)", false],
    ["a".repeat(11), false],
    ["x".repeat(5001), false],
    [Array.from({ length: 101 }, () => "line").join("\n"), false],
  ] as const)("validates post content %#", (content, valid) => {
    expect(validatePostContent(content).valid).toBe(valid);
  });

  it("allows HTML in post content only when explicitly requested", () => {
    expect(validatePostContent("<b>safe bold</b>", { allowHtml: true }).valid).toBe(true);
    expect(validatePostContent("<script>x</script>", { allowHtml: false }).valid).toBe(false);
  });
});

describe("shared schema validator and amount bounds", () => {
  it("accepts a complete required schema", () => {
    expect(
      validateSchema(
        { name: "sky", count: 3, tags: ["a"], role: "user" },
        [
          { field: "name", rules: [{ type: "required" }, { type: "string" }, { type: "min", value: 3 }] },
          { field: "count", rules: [{ type: "number" }, { type: "min", value: 1 }, { type: "max", value: 10 }] },
          { field: "tags", rules: [{ type: "array" }] },
          { field: "role", rules: [{ type: "enum", value: ["user", "admin"] }] },
        ],
      ),
    ).toEqual({ valid: true, errors: [] });
  });

  it.each([
    [{}, "name is required"],
    [{ name: 12 }, "name must be a string"],
    [{ name: "ab" }, "name must be at least 3 characters"],
    [{ name: "sky", count: "3" }, "count must be a number"],
    [{ name: "sky", count: 0 }, "count must be at least 1"],
    [{ name: "sky", count: 11 }, "count must be at most 10"],
    [{ name: "sky", tags: "nope" }, "tags must be an array"],
    [{ name: "sky", role: "guest" }, "role must be one of: user, admin"],
  ] as const)("rejects schema payload %#", (data, message) => {
    const result = validateSchema(data as Record<string, unknown>, [
      { field: "name", rules: [{ type: "required" }, { type: "string" }, { type: "min", value: 3 }] },
      { field: "count", rules: [{ type: "number" }, { type: "min", value: 1 }, { type: "max", value: 10 }] },
      { field: "tags", rules: [{ type: "array" }] },
      { field: "role", rules: [{ type: "enum", value: ["user", "admin"] }] },
    ]);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(message);
  });

  it.each([
    [5, 1, 10, true],
    [1, 1, 10, true],
    [10, 1, 10, true],
    [0, 1, 10, false],
    [11, 1, 10, false],
    [Number.NaN, 1, 10, false],
    [Number.POSITIVE_INFINITY, 1, 10, false],
  ] as const)("validates amount %s in [%s, %s]", (amount, min, max, valid) => {
    expect(validateAmount(amount, min, max).valid).toBe(valid);
  });
});

describe("RBAC permission matrix", () => {
  it.each(rbacMatrix)("$role $permission allowed=$allowed", ({ role, permission, allowed }) => {
    expect(hasPermission(role, permission)).toBe(allowed);
  });

  it.each(roles)("returns a permission list for %s", (role) => {
    const permissions = getPermissions(role);
    expect(Array.isArray(permissions)).toBe(true);
    if (role === "guest") expect(permissions).toEqual([]);
    else expect(permissions.length).toBeGreaterThan(0);
  });

  it("requires every listed permission for hasAllPermissions", () => {
    expect(hasAllPermissions("user", ["post:create", "dm:send"])).toBe(true);
    expect(hasAllPermissions("user", ["post:create", "admin:users"])).toBe(false);
    expect(hasAnyPermission("user", ["admin:users", "dm:send"])).toBe(true);
    expect(hasAnyPermission("guest", ["post:create", "dm:send"])).toBe(false);
  });

  it("orders the role hierarchy from guest to superadmin", () => {
    expect(isHigherRole("admin", "user")).toBe(true);
    expect(isHigherRole("user", "admin")).toBe(false);
    expect(isHigherRole("moderator", "creator")).toBe(true);
    expect(getMinimumRole("post:create")).toBe("user");
    expect(getMinimumRole("mod:ban")).toBe("moderator");
    expect(getMinimumRole("admin:system")).toBe("superadmin");
    expect(getMinimumRole("admin:users")).toBe("admin");
  });
});

describe("content policy, sanitization, and display helpers", () => {
  it("flags repeated spam patterns and guaranteed-profit scam language", () => {
    const spam = checkContentPolicies("abcdeabcdeabcdeabcdeabcde");
    expect(spam.violations.some((item) => item.policyId === "spam")).toBe(true);
    const scam = checkContentPolicies("This is a guaranteed profit plan");
    expect(scam.violations.some((item) => item.policyId === "scam")).toBe(true);
    expect(checkContentPolicies("A normal community update").violations).toEqual([]);
  });

  it.each([
    ["  <b>Hello</b>  ", "Hello"],
    ["<script>alert(1)</script>keep", "alert(1)keep"],
    ["plain text", "plain text"],
    ["&lt;tag&gt;", "<tag>"],
    ["A &amp; B", "A & B"],
    ["say &quot;hi&quot;", 'say "hi"'],
    ["it&#x27;s", "it's"],
  ] as const)("sanitizes %#", (input, expected) => {
    expect(sanitizeString(input)).toBe(expected);
  });

  it.each([
    ["Hello World", "hello-world"],
    ["  Sky School  ", "sky-school"],
    ["A_B C", "a-b-c"],
    ["Keep---dashes", "keep-dashes"],
    ["!!!", ""],
    ["x".repeat(120), "x".repeat(100)],
  ] as const)("slugifies %#", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it("truncates long strings and wallet addresses", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("abcdefghij", 8)).toBe("abcde...");
    expect(truncateAddress("1234567890abcdef", 6, 4)).toBe("123456...cdef");
    expect(truncateAddress("short", 6, 4)).toBe("short");
  });

  it("parses mentions and hashtags from post text", () => {
    expect(parseMentions("hi @sky_user and @HopeAI")).toEqual(["sky_user", "HopeAI"]);
    expect(parseHashtags("learn #SkySchool and #hope_ai")).toEqual(["SkySchool", "hope_ai"]);
    expect(parseMentions("no mentions")).toEqual([]);
  });

  it("hashes data deterministically and verifies integrity", () => {
    const hash = hashData("skycoin4444");
    expect(hashData("skycoin4444")).toBe(hash);
    expect(verifyIntegrity("skycoin4444", hash)).toBe(true);
    expect(verifyIntegrity("tampered", hash)).toBe(false);
  });

  it.each([
    [12, "12"],
    [1500, "1.5K"],
    [2_500_000, "2.5M"],
    [3_000_000_000, "3.0B"],
  ] as const)("formats compact number %s", (value, expected) => {
    expect(formatCompactNumber(value)).toBe(expected);
  });
});

describe("shared utils pagination, upload, and identity validators", () => {
  it.each([
    [1, 20, true],
    [2, 1, true],
    [1, 100, true],
    [0, 20, false],
    [-1, 20, false],
    [1.5, 20, false],
    [1, 0, false],
    [1, 101, false],
    [1, 1.2, false],
  ] as const)("validates pagination page=%s limit=%s", (page, limit, valid) => {
    expect(Validators.isValidPagination(page, limit).valid).toBe(valid);
  });

  it.each([
    ["user@example.com", true],
    ["bad", false],
    ["user@localhost", false],
  ] as const)("utils email %s", (email, valid) => {
    expect(Validators.isValidEmail(email)).toBe(valid);
  });

  it.each([
    ["sky_user", true],
    ["ab", false],
    ["has space", false],
    ["a".repeat(31), false],
  ] as const)("utils username %s", (username, valid) => {
    expect(Validators.isValidUsername(username)).toBe(valid);
  });

  it.each([
    ["0x742d35Cc6634C0532925a3b844Bc454e4438f44e", true],
    ["0xinvalid", false],
    ["1BoatSLRHtKNngkdXEeobR76b53LETtpyT", true],
    ["O0Il", false],
  ] as const)("utils wallet %s", (address, valid) => {
    expect(Validators.isValidWalletAddress(address)).toBe(valid);
  });

  it.each([
    ["#fff", true],
    ["#AABBCC", true],
    ["#abcd", false],
    ["red", false],
  ] as const)("hex color %s", (color, valid) => {
    expect(Validators.isValidHexColor(color)).toBe(valid);
  });

  it.each([
    ["sky-school", true],
    ["ab", true],
    ["A", false],
    ["-lead", false],
    ["trail-", false],
    ["has_underscore", false],
  ] as const)("slug %s", (slug, valid) => {
    expect(Validators.isValidSlug(slug)).toBe(valid);
  });

  it.each([
    ["1", true],
    ["0.000000000000000001", true],
    ["0", false],
    ["-1", false],
    ["1.1234567890123456789", false],
    ["abc", false],
  ] as const)("token amount string %s", (amount, valid) => {
    expect(Validators.isValidTokenAmount(amount)).toBe(valid);
  });

  it("rejects oversized or disallowed uploads and accepts a small jpeg", () => {
    expect(Validators.isValidFileUpload({ size: 1024, type: "image/jpeg" }).valid).toBe(true);
    expect(Validators.isValidFileUpload({ size: 11 * 1024 * 1024, type: "image/jpeg" }).valid).toBe(false);
    expect(Validators.isValidFileUpload({ size: 1024, type: "application/x-msdownload" }).valid).toBe(false);
  });

  it("accepts a date range inside one year and rejects inverted or oversized ranges", () => {
    const start = new Date("2026-01-01T00:00:00.000Z");
    const end = new Date("2026-02-01T00:00:00.000Z");
    expect(Validators.isValidDateRange(start, end)).toBe(true);
    expect(Validators.isValidDateRange(end, start)).toBe(false);
    expect(Validators.isValidDateRange(start, new Date("2027-01-03T00:00:00.000Z"))).toBe(false);
  });

  it("counts unicode content length rather than UTF-16 code units", () => {
    expect(Validators.isValidContent("😀😀", 2, 2)).toBe(true);
    expect(Validators.isValidContent("😀😀😀", 1, 2)).toBe(false);
  });
});
