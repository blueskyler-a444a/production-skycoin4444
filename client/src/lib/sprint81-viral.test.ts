import { describe, expect, it } from "vitest";
import { referralInviteUrl, shareCopyForCertificate, shareCopyForCharity, shareCopyForWin } from "@shared/sprint81-fair";

describe("Sprint 81 viral share helpers", () => {
  it("embeds the signed-in handle on invite links", () => {
    expect(referralInviteUrl("https://skycoin4444.com/", "@neon")).toBe("https://skycoin4444.com/signup?ref=neon");
  });

  it("writes the share headlines people actually post", () => {
    expect(shareCopyForWin({ multiplier: 12.4, charity: 44 })).toContain("12.4x on SkyCrash");
    expect(shareCopyForCertificate("PGP & DevOps")).toContain("Certified in PGP & DevOps");
    expect(shareCopyForCharity(88)).toContain("88 SKY444T for charity");
  });
});
