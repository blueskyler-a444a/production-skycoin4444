import { describe, expect, it } from "vitest";
import {
  AGENT_WORKFLOWS,
  MICRO_DELIGHTS,
  accessibilityProfile,
  chessMetaphor,
  comboProgress,
  comboQuest,
  dadMode,
  personalizationSummary,
  seasonalTouch,
  trustMoment,
} from "./delight";

describe("outside-box round 2: delight + combos", () => {
  it("combo quests are deterministic per date and close the loop", () => {
    const a = comboQuest("2027-01-01");
    const b = comboQuest("2027-01-01");
    expect(a).toEqual(b);
    expect(a.steps).toHaveLength(3);
    const progress = comboProgress(a.steps.map((s) => s.step), a.steps.map((s) => s.step));
    expect(progress.loopClosed).toBe(true);
    expect(progress.note).toContain("never spending");
  });
  it("micro-delights cover signature trio; seasonal local flavor", () => {
    const areas = MICRO_DELIGHTS.map((d) => d.area);
    expect(areas).toContain("HOPE");
    expect(areas).toContain("SkyChat");
    expect(areas).toContain("SkySchool");
    expect(seasonalTouch({ month: 10, city: "Fayetteville" }).touch).toContain("Ozark");
    expect(seasonalTouch({ month: 1, city: "Fayetteville" }).season).toBe("winter");
  });
  it("accessibility, trust moments, dad mode, chess metaphors", () => {
    const profile = accessibilityProfile({ reducedMotion: true, largeText: true, highContrast: false, screenReader: true, captions: true, oneHanded: true });
    expect(profile.applied.length).toBeGreaterThanOrEqual(6);
    expect(trustMoment("checkout").moment).toContain("before paying");
    expect(dadMode({ kidsAges: [6], minutesAvailable: 30 }).safety).toContain("no public kid profiles");
    expect(dadMode({ kidsAges: [], minutesAvailable: 5 }).suggestion).toContain("10-minute");
    expect(chessMetaphor("agents")).toContain("you are still the player");
  });
  it("personalization opt-in; agent workflows labeled by area", () => {
    expect(personalizationSummary({ interests: ["chess"], memoryConsent: false, recommendationSlidersCustomized: false }).memory).toBe("off");
    expect(AGENT_WORKFLOWS.map((w) => w.area)).toContain("SkyCommunity+SkyChat");
  });
});
