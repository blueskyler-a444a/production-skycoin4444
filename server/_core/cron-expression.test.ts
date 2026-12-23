import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { assertSafeCronExpression } from "./cron-expression";

const validExpressions = [
  "0 0 */6 * * *",
  "0 9 * * 1-5",
  "*/5 * * * *",
  "0 0 1 1 *",
  "15 14 1 * *",
  "0 22 * * 1-5",
  "0 0 * * 0",
  "0 12 * * MON",
  "0 12 * * MON-FRI",
  "0 0 1-15 * *",
  "0 0,12 * * *",
  "0 8-10 * * *",
  "5 4 * * SUN",
  "0 0 1 JAN *",
  "0 0 * * 1,3,5",
  "30 2 * * *",
  "0 */2 * * *",
  "0 0 1-7 * 1",
  "0 6,18 * * *",
  "0 0 1 1,6 *",
  "0 0 * * 7",
  "59 23 31 12 6",
  "0 0 1 JAN-MAR *",
  "15 10 * * MON-FRI",
  "0 */6 * * *",
  "0 0 1-15/2 * *",
];

const invalidExpressions: unknown[] = [
  "",
  "   ",
  "* * * *",
  "* * * * * * *",
  "0 0 */0 * * *",
  "0 0 * * * *; DROP",
  "0 0 * * * * && reboot",
  "0 0 * * *\n*",
  "0 0 * * * * # comment",
  "0 0 * * * $(whoami)",
  "`0 0 * * *`",
  "0 0 * * * *; SELECT 1",
  `0 ${"*,".repeat(40)}* * * *`,
  `0 0 */6 * * * ${"1,".repeat(40)}1`,
  "0 0,1,2,3,4,5,6,7,8 * * *",
  "0 0 1-2-3 * *",
  "0 0 * * MONDAY",
  "99 99 99 99 99",
  "60 0 * * *",
  "0 24 * * *",
  "0 0 0 * *",
  "0 0 * 13 *",
  "0 0 * * 8",
  "0 0 * * FOO",
  "0 0 * FOO *",
  "0 0 * * * * *",
  "*/0 * * * *",
  "0 0 * * * /0",
  null,
  12,
  { cron: "0 0 * * *" },
  ["0 0 * * *"],
];

describe("assertSafeCronExpression", () => {
  it.each(validExpressions)("accepts safe expression %s", (expression) => {
    expect(assertSafeCronExpression(expression)).toBe(expression);
  });

  it("trims surrounding whitespace on an otherwise safe expression", () => {
    expect(assertSafeCronExpression("  0 9 * * 1-5  ")).toBe("0 9 * * 1-5");
  });

  it.each(invalidExpressions)("rejects unsafe or unbounded expression %#", (expression) => {
    expect(() => assertSafeCronExpression(expression)).toThrow(TRPCError);
  });

  it("rejects oversized fields that could expand without bound", () => {
    expect(() => assertSafeCronExpression("0 0 1,2,3,4,5,6,7,8,9 * *")).toThrow(TRPCError);
    expect(() => assertSafeCronExpression(`0 ${"1".repeat(21)} * * *`)).toThrow(TRPCError);
  });
});
