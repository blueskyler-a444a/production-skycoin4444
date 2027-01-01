import { describe, expect, it } from "vitest";
import {
  auditFirstImpression, foundingPanelState, HOME_PRIMARY_CTAS, HOME_QUICK_PILLS,
  NEXT_SPRINT_GUARDRAILS, nextSprintAudit, wave1ScreenState,
} from "./next-sprint";

describe("next sprint polish", () => {
  it("home CTAs carry no gambling and meet touch targets", () => {
    const all = [...HOME_PRIMARY_CTAS, ...HOME_QUICK_PILLS];
    expect(all.some((c) => /blackjack|casino/i.test(`${c.label} ${c.href}`))).toBe(false);
    expect(all.every((c) => c.minTouchTargetPx >= 44)).toBe(true);
    expect(HOME_PRIMARY_CTAS[1].href).toBe("/living");
    expect(nextSprintAudit()).toEqual([]);
  });

  it("first-impression audit flags gambling, hype, and missing honesty", () => {
    const issues = auditFirstImpression({
      ctas: [{ href: "/game/blackjack", label: "Play Blackjack", testId: "x", minTouchTargetPx: 32 }],
      headline: "Guaranteed returns, to the moon",
      statusLine: "Join now",
    });
    expect(issues.length).toBeGreaterThanOrEqual(4);
  });

  it("wave1 states are honest and screen-reader friendly", () => {
    expect(wave1ScreenState({ isLoading: true, isError: false, ledgerEntries: 0, entitlements: 0 }).state).toBe("loading");
    const err = wave1ScreenState({ isLoading: false, isError: true, ledgerEntries: 0, entitlements: 0 });
    expect(err.state).toBe("error");
    expect(err.ariaLive).toBe("assertive");
    expect(err.message).toContain("Nothing was charged");
    expect(wave1ScreenState({ isLoading: false, isError: false, ledgerEntries: 0, entitlements: 0 }).state).toBe("empty");
    expect(wave1ScreenState({ isLoading: false, isError: false, ledgerEntries: 2, entitlements: 1 }).state).toBe("ready");
  });

  it("founding panel validates pseudonyms, stores and promises nothing", () => {
    const ok = foundingPanelState({ handle: "fayetteville_founder", interests: ["chess"] });
    expect(ok.ready).toBe(true);
    expect(ok.stored).toBe(false);
    expect(ok.promised).toBe(false);
    expect(foundingPanelState({ handle: "a@b.com", interests: [] }).ready).toBe(false);
  });

  it("guardrails stay locked", () => {
    expect(NEXT_SPRINT_GUARDRAILS.gamblingCtas).toBe(false);
    expect(NEXT_SPRINT_GUARDRAILS.mainnet).toBe(false);
    expect(NEXT_SPRINT_GUARDRAILS.collectsPersonalData).toBe(false);
    expect(NEXT_SPRINT_GUARDRAILS.promisedReturns).toBe(false);
  });
});
