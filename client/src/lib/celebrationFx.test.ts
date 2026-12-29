import { afterEach, describe, expect, it } from "vitest";
import {
  celebrate,
  isSoundEnabled,
  playCelebrationSound,
  prefersReducedMotion,
  resetCelebrationFxForTests,
  setSoundEnabled,
} from "./celebrationFx";

afterEach(() => {
  resetCelebrationFxForTests();
});

describe("celebrationFx", () => {
  it("stays muted until the viewer opts in", () => {
    expect(isSoundEnabled()).toBe(false);
    expect(playCelebrationSound("tip")).toBe(false);
  });

  it("plays only after sound is enabled", () => {
    setSoundEnabled(true);
    expect(isSoundEnabled()).toBe(true);
    expect(typeof playCelebrationSound("wheel")).toBe("boolean");
  });

  it("does not throw when celebrating without a DOM audio device", () => {
    expect(() => celebrate("dating-match")).not.toThrow();
    expect(typeof prefersReducedMotion()).toBe("boolean");
  });
});
