import { describe, expect, it } from "vitest";
import { sanitizeA11ySettings } from "../lib/voiceA11ySettings";

describe("Track Eyes defaults", () => {
  it("keeps dwell-to-click strictly off unless Track Eyes was explicitly enabled", () => {
    expect(sanitizeA11ySettings(null).trackEyes).toBe(false);
    expect(sanitizeA11ySettings(null).dwellClick).toBe(false);
    expect(sanitizeA11ySettings({ dwellClick: true }).dwellClick).toBe(false);
    expect(sanitizeA11ySettings({ trackEyes: true }).dwellClick).toBe(true);
    expect(sanitizeA11ySettings({ hawking: true, switchScan: true }).trackEyes).toBe(false);
  });
});
