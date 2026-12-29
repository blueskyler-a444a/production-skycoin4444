import { describe, expect, it } from "vitest";
import { friendlyGuestPlayError } from "./guestPlayError";
import { formatOptionalNumber } from "./formatNumber";

describe("guest play and number formatting", () => {
  it("turns Keno validation failures into a friendly prompt", () => {
    expect(friendlyGuestPlayError(new Error('[{"code":"too_small","minimum":1,"path":["picks"]}]'))).toBe(
      "Pick at least 1 Keno number before playing.",
    );
    expect(friendlyGuestPlayError(new Error("BAD_REQUEST"))).toBe("That round could not settle. Check your bet and try again.");
  });

  it("keeps the guest-play cooldown retry hint visible", () => {
    expect(friendlyGuestPlayError(new Error("Guest play is cooling down. Try again in 5 seconds."))).toBe(
      "Guest play is cooling down. Try again in 5 seconds.",
    );
  });

  it("does not crash when optional counts are missing", () => {
    expect(formatOptionalNumber(undefined)).toBe("—");
    expect(formatOptionalNumber(1200)).toBe((1200).toLocaleString());
  });
});
