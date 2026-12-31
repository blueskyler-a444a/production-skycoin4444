import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ensureGuestTrialCookie, guestTrialKey, HOPE_AI_GUEST_TRIAL_COOKIE,
  HOPE_AI_GUEST_TRIAL_LIMIT, MAX_GUEST_TRIAL_KEYS, peekGuestHopeTrial,
  pruneExpiredGuestTrials, readGuestTrialCookie, consumeGuestHopeTrial,
  resetGuestHopeTrialForTests,
} from "./hope-ai-guest-trial";

describe("HOPE AI guest trial memory bounds", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T15:00:00.000Z"));
    resetGuestHopeTrialForTests();
  });
  afterEach(() => {
    resetGuestHopeTrialForTests();
    vi.useRealTimers();
  });

  it("allows the configured trial limit and then fails closed", () => {
    const key = "ip:192.0.2.1";
    expect(peekGuestHopeTrial(key).remaining).toBe(HOPE_AI_GUEST_TRIAL_LIMIT);
    expect(consumeGuestHopeTrial(key).remaining).toBe(2);
    expect(consumeGuestHopeTrial(key).remaining).toBe(1);
    expect(consumeGuestHopeTrial(key).exhausted).toBe(true);
    expect(consumeGuestHopeTrial(key).used).toBe(3);
  });
  it("reads the named cookie without matching similarly prefixed names", () => {
    expect(readGuestTrialCookie("other_hope_guest_trial=x; hope_guest_trial=abc")).toBe("abc");
    expect(readGuestTrialCookie("hope_guest_trial_extra=bad")).toBeNull();
    expect(readGuestTrialCookie(undefined)).toBeNull();
  });
  it("uses a cookie identity before falling back to the IP", () => {
    expect(guestTrialKey("192.0.2.2", "hope_guest_trial=abc")).toBe("cookie:abc");
    expect(guestTrialKey("192.0.2.2", undefined)).toBe("ip:192.0.2.2");
    expect(guestTrialKey(undefined, undefined)).toBe("ip:unknown");
  });
  it("creates an HttpOnly SameSite cookie and preserves an existing value", () => {
    const setCookie = vi.fn();
    const value = ensureGuestTrialCookie(undefined, setCookie);
    expect(value).toBeTruthy();
    expect(setCookie).toHaveBeenCalledWith(HOPE_AI_GUEST_TRIAL_COOKIE, value,
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/" }));
    expect(ensureGuestTrialCookie(`hope_guest_trial=${value}`, setCookie)).toBe(value);
    expect(setCookie).toHaveBeenCalledTimes(1);
  });
  it("resets an expired trial window", () => {
    const key = "ip:192.0.2.3";
    consumeGuestHopeTrial(key);
    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + 1);
    expect(peekGuestHopeTrial(key).remaining).toBe(HOPE_AI_GUEST_TRIAL_LIMIT);
  });
  it("prunes expired entries on the periodic cleanup boundary", () => {
    consumeGuestHopeTrial("ip:192.0.2.4");
    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + 1);
    expect(pruneExpiredGuestTrials()).toBe(1);
    expect(peekGuestHopeTrial("ip:192.0.2.4").used).toBe(0);
  });
  it("bounds distinct in-memory identities and fails closed at capacity", () => {
    for (let i = 0; i < MAX_GUEST_TRIAL_KEYS; i += 1) consumeGuestHopeTrial(`cookie:trial-${i}`);
    const overflow = peekGuestHopeTrial("cookie:overflow");
    expect(overflow.exhausted).toBe(true);
    expect(overflow.remaining).toBe(0);
    expect(consumeGuestHopeTrial("cookie:overflow").exhausted).toBe(true);
  });
});
