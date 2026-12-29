import { describe, expect, it } from "vitest";
import { getHomePulse } from "./home-pulse";

describe("home pulse", () => {
  it("returns labeled live and sandbox stats without inventing wins", async () => {
    const pulse = await getHomePulse();
    expect(pulse.onlineUsers.source).toBe("live");
    expect(pulse.onlineUsers.value).toBeGreaterThanOrEqual(0);
    expect(pulse.tipsToday.source).toBe("sandbox");
    expect(pulse.tipsToday.count).toBeGreaterThanOrEqual(0);
    expect(pulse.tipsToday.amountSky444t).toBeGreaterThanOrEqual(0);
    expect(pulse.charityPot.source).toBe("sandbox");
    expect(pulse.charityPot.mistakeJarSky444t).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(pulse.recentWins)).toBe(true);
    for (const win of pulse.recentWins) {
      expect(win.label.length).toBeGreaterThan(0);
      expect(win.detail.length).toBeGreaterThan(0);
    }
  });
});
