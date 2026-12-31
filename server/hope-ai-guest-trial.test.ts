import { afterEach, describe, expect, it, vi } from "vitest";
import {
  consumeGuestHopeTrial,
  guestTrialKey,
  peekGuestHopeTrial,
  readGuestTrialCookie,
  ensureGuestTrialCookie,
  resetGuestHopeTrialForTests,
} from "./hope-ai-guest-trial";

describe("HOPE AI guest trial storage bounds", () => {
  afterEach(() => {
    resetGuestHopeTrialForTests();
    vi.restoreAllMocks();
  });

  it("rejects malformed or oversized guest trial cookies", () => {
    expect(readGuestTrialCookie("hope_guest_trial=valid_123")).toBe("valid_123");
    expect(readGuestTrialCookie("hope_guest_trial=bad.value")).toBeNull();
    expect(readGuestTrialCookie(`hope_guest_trial=${"x".repeat(129)}`)).toBeNull();
  });

  it("keeps guest trial state within a fixed process-memory bound", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
    for (let index = 0; index < 10_000; index += 1) {
      consumeGuestHopeTrial(`cookie:guest-${index}`);
    }
    consumeGuestHopeTrial("cookie:overflow-entry");

    expect(peekGuestHopeTrial("cookie:overflow-entry").used).toBe(1);
    expect(peekGuestHopeTrial("cookie:guest-0").used).toBe(0);
    expect(peekGuestHopeTrial("cookie:guest-9999").used).toBe(1);
  });

  it("removes expired trial entries before admitting new keys", () => {
    let timestamp = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => timestamp);
    consumeGuestHopeTrial("cookie:expired");
    timestamp += 24 * 60 * 60 * 1000 + 1;
    expect(consumeGuestHopeTrial("cookie:new").used).toBe(1);
    expect(peekGuestHopeTrial("cookie:expired").used).toBe(0);
  });


  it("sets the secure cookie attribute in production", () => {
    const setCookie = vi.fn();
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const value = ensureGuestTrialCookie(undefined, setCookie);
      expect(value).toMatch(/^[A-Za-z0-9_-]{1,128}$/);
      expect(setCookie).toHaveBeenCalledWith("hope_guest_trial", value, expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
      }));
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });

  it("bounds oversized caller-supplied keys to one safe bucket", () => {
    const hugeKey = "x".repeat(1000);
    expect(consumeGuestHopeTrial(hugeKey).used).toBe(1);
    expect(peekGuestHopeTrial(hugeKey).used).toBe(1);
  });
});
