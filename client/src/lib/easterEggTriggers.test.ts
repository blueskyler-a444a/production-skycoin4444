import { describe, expect, it } from "vitest";
import { matchEasterEggTrigger, matchKonamiVariant } from "@shared/sprint80";
import { parseVoiceCommand } from "./voiceCommandParser";
import {
  eggFromTypedBuffer,
  recordTap,
  resolveLogoTapEgg,
  resolveMoonTapEgg,
  resolveStarTapEgg,
} from "./easterEggTriggers";
import { listFoundEasterEggs, markEasterEggFound, resetFoundEasterEggsForTests } from "./easterEggFound";

describe("family Easter egg triggers", () => {
  it("matches secret typed words and voice phrases for every keepsake", () => {
    expect(matchEasterEggTrigger("summerskye")).toBe("summer");
    expect(matchEasterEggTrigger("alexisjane")).toBe("alexis");
    expect(matchEasterEggTrigger("lunaavigail")).toBe("luna");
    expect(matchEasterEggTrigger("kayleealexis")).toBe("kaylee");
    expect(matchEasterEggTrigger("4444kids")).toBe("kids");
    expect(eggFromTypedBuffer("xxsummerskye")).toBe("summer");
    expect(parseVoiceCommand("for Summer")).toMatchObject({ kind: "easter-egg", eggKey: "summer" });
    expect(parseVoiceCommand("for Luna")).toMatchObject({ kind: "easter-egg", eggKey: "luna" });
    expect(parseVoiceCommand("for Alexis")).toMatchObject({ kind: "easter-egg", eggKey: "alexis" });
    expect(parseVoiceCommand("for Kaylee")).toMatchObject({ kind: "easter-egg", eggKey: "kaylee" });
    expect(parseVoiceCommand("for my kids")).toMatchObject({ kind: "easter-egg", eggKey: "kids" });
  });

  it("matches Konami variants and hidden tap counts", () => {
    const prefix = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"];
    expect(matchKonamiVariant([...prefix, "KeyS"])).toBe("summer");
    expect(matchKonamiVariant([...prefix, "KeyJ"])).toBe("alexis");
    expect(matchKonamiVariant([...prefix, "KeyL"])).toBe("luna");
    expect(matchKonamiVariant([...prefix, "KeyA"])).toBe("kaylee");
    expect(matchKonamiVariant([...prefix, "KeyK"])).toBe("kids");
    expect(resolveLogoTapEgg(4)).toBe("kids");
    expect(resolveLogoTapEgg(7)).toBe("summer");
    expect(resolveStarTapEgg(4)).toBe("kaylee");
    expect(resolveStarTapEgg(7)).toBe("alexis");
    expect(resolveMoonTapEgg(4, true)).toBe("luna");
    expect(resolveMoonTapEgg(4, false)).toBeNull();
    expect(recordTap([1, 2], 4000, 3000)).toEqual([4000]);
  });

  it("remembers found eggs for palette and constellation use", () => {
    resetFoundEasterEggsForTests();
    expect(listFoundEasterEggs()).toEqual([]);
    markEasterEggFound("luna");
    expect(listFoundEasterEggs()).toEqual(["luna"]);
  });
});
