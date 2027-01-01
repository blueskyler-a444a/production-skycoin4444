import { describe, expect, it } from "vitest";
import { DISABLED_WAGERING_ROUTES, GAMBLING_AUDIT, gamblingAuditIssues, isDisabledWageringRoute } from "./gambling-audit";

describe("legacy gambling audit", () => {
  it("wagering and cash-out are disabled, redirect to skill games", () => {
    expect(GAMBLING_AUDIT.wageringEnabled).toBe(false);
    expect(GAMBLING_AUDIT.cashOutEnabled).toBe(false);
    expect(GAMBLING_AUDIT.redirect).toBe("/play");
    expect(gamblingAuditIssues()).toEqual([]);
  });
  it("inventory covers casino and game routes, preserves skill/paper", () => {
    expect(isDisabledWageringRoute("/casino")).toBe(true);
    expect(isDisabledWageringRoute("/game/blackjack")).toBe(true);
    expect(isDisabledWageringRoute("/play")).toBe(false);
    expect(DISABLED_WAGERING_ROUTES.length).toBeGreaterThanOrEqual(24);
    expect(GAMBLING_AUDIT.preserved).toContain("/trade-room");
  });
});
