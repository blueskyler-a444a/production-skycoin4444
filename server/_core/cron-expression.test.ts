import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { assertSafeCronExpression } from "./cron-expression";

describe("assertSafeCronExpression", () => {
  it("accepts the default sprint heartbeat expression", () => {
    expect(assertSafeCronExpression("0 0 */6 * * *")).toBe("0 0 */6 * * *");
  });

  it("accepts a 5-field expression", () => {
    expect(assertSafeCronExpression("0 9 * * 1-5")).toBe("0 9 * * 1-5");
  });

  it("rejects unbounded wildcard lists", () => {
    expect(() => assertSafeCronExpression(`0 ${"*,".repeat(40)}* * * *`)).toThrow(TRPCError);
  });

  it("rejects oversized expressions", () => {
    expect(() => assertSafeCronExpression(`0 0 */6 * * * ${"1,".repeat(40)}1`)).toThrow(TRPCError);
  });

  it("rejects zero steps and unsupported characters", () => {
    expect(() => assertSafeCronExpression("0 0 */0 * * *")).toThrow(TRPCError);
    expect(() => assertSafeCronExpression("0 0 * * * *; DROP")).toThrow(TRPCError);
  });
});
