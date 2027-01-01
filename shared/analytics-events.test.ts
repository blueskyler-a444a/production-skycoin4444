import { describe, expect, it } from "vitest";
import { ANALYTICS_EVENTS, makeEvent, PERFORMANCE_BUDGETS, SUCCESS_METRICS } from "./analytics-events";

describe("analytics taxonomy", () => {
  it("every event maps to an area and a success metric", () => {
    const metricIds = new Set(SUCCESS_METRICS.map((m) => m.id));
    for (const spec of Object.values(ANALYTICS_EVENTS)) {
      expect(spec.area.length).toBeGreaterThan(0);
      expect(metricIds.has(spec.metric as never)).toBe(true);
    }
  });

  it("events accept numeric/boolean props and reject private/free-text props", () => {
    expect(makeEvent("shop.checkout_completed", { totalCredits: 250, items: 3 }).metric).toBe("utility-circulation");
    expect(() => makeEvent("shop.checkout_completed", { email: 1 })).toThrow(/forbidden/);
    expect(() => makeEvent("shop.search", { query: "chess" as never })).toThrow(/number\|boolean/);
  });

  it("performance budgets are set and sane", () => {
    expect(PERFORMANCE_BUDGETS.lcpMs).toBeLessThanOrEqual(2500);
    expect(PERFORMANCE_BUDGETS.cls).toBeLessThanOrEqual(0.1);
  });
});
