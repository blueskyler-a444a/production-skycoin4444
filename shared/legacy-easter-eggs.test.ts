import { describe, expect, it } from "vitest";
import { dailyLegacyEgg, LEGACY_EGGS, legacyAudit } from "./legacy-easter-eggs";

describe("legacy easter eggs", () => {
  it("daily egg is deterministic and wraps", () => {
    expect(dailyLegacyEgg(0).id).toBe(LEGACY_EGGS[0].id);
    expect(dailyLegacyEgg(LEGACY_EGGS.length).id).toBe(LEGACY_EGGS[0].id);
    expect(dailyLegacyEgg(-1).id).toBe(LEGACY_EGGS[LEGACY_EGGS.length - 1].id);
  });
  it("audit clean, follow-blue and 4444 present", () => {
    expect(legacyAudit()).toEqual([]);
    expect(LEGACY_EGGS.map((e) => e.id)).toContain("follow-blue");
    expect(LEGACY_EGGS.map((e) => e.id)).toContain("4444");
  });
});
