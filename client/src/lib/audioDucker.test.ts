import { describe, expect, it } from "vitest";
import { AUDIO_DUCK_RAMP_MS, AudioDucker, type DuckableMedia, type GainLike } from "./audioDucker";

function fakeMedia(volume = 0.8): DuckableMedia & { pauseCalls: number; playCalls: number } {
  return {
    volume,
    paused: false,
    pauseCalls: 0,
    playCalls: 0,
    pause() {
      this.paused = true;
      this.pauseCalls += 1;
    },
    play() {
      this.paused = false;
      this.playCalls += 1;
    },
  };
}

describe("audioDucker", () => {
  it("ramps a GainNode down over ~180ms and fades media before pausing", async () => {
    const media = fakeMedia(1);
    const ramps: Array<{ value: number; end: number }> = [];
    const gain: GainLike = {
      gain: {
        value: 1,
        linearRampToValueAtTime(value, endTime) {
          ramps.push({ value, end: endTime });
          this.value = value;
        },
      },
    };
    const ducker = new AudioDucker({
      rampMs: AUDIO_DUCK_RAMP_MS,
      getMedia: () => [media],
      createContext: () => ({
        currentTime: 2,
        destination: {},
        createGain: () => gain,
      }),
      schedule: (fn) => {
        fn();
        return 0 as unknown as ReturnType<typeof setTimeout>;
      },
      cancel: () => {},
      fadeSteps: 4,
    });

    await ducker.duck();
    expect(ducker.isDucked()).toBe(true);
    expect(ramps[0]).toEqual({ value: 0, end: 2 + AUDIO_DUCK_RAMP_MS / 1000 });
    expect(media.volume).toBe(0);
    expect(media.paused).toBe(true);
    expect(media.pauseCalls).toBe(1);
  });

  it("restores media volume and gain when unducked", async () => {
    const media = fakeMedia(0.6);
    const gain: GainLike = {
      gain: {
        value: 1,
        linearRampToValueAtTime(value) {
          this.value = value;
        },
      },
    };
    const ducker = new AudioDucker({
      getMedia: () => [media],
      createContext: () => ({
        currentTime: 0,
        destination: {},
        createGain: () => gain,
      }),
      schedule: (fn) => {
        fn();
        return 0 as unknown as ReturnType<typeof setTimeout>;
      },
      cancel: () => {},
      fadeSteps: 3,
    });

    await ducker.duck();
    await ducker.unduck();
    expect(ducker.isDucked()).toBe(false);
    expect(media.volume).toBeCloseTo(0.6);
    expect(media.paused).toBe(false);
    expect(gain.gain.value).toBe(1);
  });
});
