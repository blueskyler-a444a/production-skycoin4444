import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { matchEasterEggTrigger } from "@shared/sprint80";
import { parseVoiceCommand } from "@/lib/voiceCommandParser";
import {
  getPublicEasterEgg,
  listAdminEasterEggs,
  resetEasterEggMemoryForTests,
  unlockEasterEgg,
  updateEasterEgg,
} from "./easter-egg-store";
import { appRouter } from "./routers";

describe("Sprint 99 family Easter eggs", () => {
  it("opens each family keepsake from typed words and voice commands", async () => {
    await resetEasterEggMemoryForTests();
    expect(matchEasterEggTrigger("kayleealexis")).toBe("kaylee");
    expect(matchEasterEggTrigger("summerskye")).toBe("summer");
    expect(matchEasterEggTrigger("alexisjane")).toBe("alexis");
    expect(matchEasterEggTrigger("lunaavigail")).toBe("luna");
    expect(parseVoiceCommand("for Summer")).toMatchObject({ eggKey: "summer" });
    const summer = await getPublicEasterEgg("summer");
    expect(summer.success).toBe(true);
    if (summer.success) {
      expect(summer.egg.title).toContain("Summer Skye");
      expect(summer.egg.dedication).toContain("Dad");
      expect(JSON.stringify(summer.egg)).not.toMatch(/Spillers|years old|school|photo/i);
    }
    const kaylee = await getPublicEasterEgg("kaylee");
    expect(kaylee.success).toBe(true);
    if (kaylee.success) expect(kaylee.egg.title).toContain("Kaylee Alexis");
    const unlocked = await unlockEasterEgg("luna", null);
    expect(unlocked.success).toBe(true);
  });

  it("lets admin customize display name, message, colors, and on/off", async () => {
    await resetEasterEggMemoryForTests();
    const saved = await updateEasterEgg({
      eggKey: "alexis",
      kidsNames: "Alexis Isabella-Jane",
      dedication: "Alexis Isabella-Jane, keep blooming and keep dreaming. Dad is cheering for you.",
      colorPrimary: "#f9a8d4",
      colorSecondary: "#c4b5fd",
      colorAccent: "#fde68a",
      enabled: true,
    });
    expect(saved.success).toBe(true);
    const blocked = await updateEasterEgg({ eggKey: "summer", dedication: "Summer is 8 years old and loves school photos." });
    expect(blocked.success).toBe(false);
    const listed = await listAdminEasterEggs();
    expect(listed.map((egg) => egg.eggKey)).toEqual(["kids", "kaylee", "summer", "alexis", "luna"]);

    const userCaller = appRouter.createCaller({
      user: { id: 1, role: "user", openId: "user" },
      req: { headers: {} },
      res: {},
    } as never);
    await expect(userCaller.easterEggs.adminUpdate({ eggKey: "luna", title: "Nope title" })).rejects.toBeInstanceOf(TRPCError);

    const adminCaller = appRouter.createCaller({
      user: { id: 99, role: "admin", openId: "admin", loginMethod: "pgp" },
      req: { headers: {} },
      res: {},
    } as never);
    const toggled = await adminCaller.easterEggs.adminUpdate({ eggKey: "luna", enabled: false, colorPrimary: "#e0e7ff" });
    expect(toggled.success).toBe(true);
    const hidden = await getPublicEasterEgg("luna");
    expect(hidden.success).toBe(false);
  });
});
