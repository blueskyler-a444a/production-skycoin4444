import { describe, expect, it } from "vitest";
import {
  achievementsFor,
  BLUE_TRAIL,
  BLUE_TRAIL_DEEP,
  capsuleOpen,
  chapterForProgress,
  dailyLegacyEgg,
  eggsForRoom,
  FOUR_FOURS,
  HOPE_EGG_PROMPTS,
  karmaForAchievements,
  KAYLEE_DEDICATION,
  LEGACY_ACHIEVEMENTS,
  LEGACY_EGGS,
  LEGACY_ROOMS,
  legacyAudit,
  legacyProgress,
  SAFE_PARENT_CONTROLS,
  STORY_CHAPTERS,
  trailForChapter,
  unlockedChapters,
  validateParentControls,
  validateTimeCapsule,
} from "./legacy-easter-eggs";

describe("legacy easter eggs", () => {
  it("daily egg is deterministic and wraps", () => {
    expect(dailyLegacyEgg(0).id).toBe(LEGACY_EGGS[0].id);
    expect(dailyLegacyEgg(LEGACY_EGGS.length).id).toBe(LEGACY_EGGS[0].id);
    expect(dailyLegacyEgg(-1).id).toBe(LEGACY_EGGS[LEGACY_EGGS.length - 1].id);
    expect(dailyLegacyEgg(44).id).toBe(dailyLegacyEgg(44).id);
  });

  it("audit clean, follow-blue and 4444 present", () => {
    expect(legacyAudit()).toEqual([]);
    expect(LEGACY_EGGS.map((e) => e.id)).toContain("follow-blue");
    expect(LEGACY_EGGS.map((e) => e.id)).toContain("4444");
    expect(LEGACY_EGGS.map((e) => e.id)).toContain("kaylee-blue-thread");
    expect(KAYLEE_DEDICATION.name).toBe("Kaylee");
    expect(KAYLEE_DEDICATION.message).not.toMatch(/@|\d{3}[- ]\d{3}[- ]\d{4}/);
  });

  it("every room has eggs and both trail layers", () => {
    for (const room of LEGACY_ROOMS) {
      expect(BLUE_TRAIL.some((t) => t.room === room)).toBe(true);
      expect(BLUE_TRAIL_DEEP.some((t) => t.room === room)).toBe(true);
    }
    expect(eggsForRoom("school").length).toBeGreaterThanOrEqual(3);
    expect(eggsForRoom("language").map((e) => e.id)).toContain("language-first-hello");
    expect(eggsForRoom("local").map((e) => e.id)).toContain("fayetteville-greenway");
    expect(eggsForRoom("nope")).toEqual([]);
  });

  it("egg ids unique and text is calm, no banned mechanics", () => {
    expect(new Set(LEGACY_EGGS.map((e) => e.id)).size).toBe(LEGACY_EGGS.length);
    const all = LEGACY_EGGS.map((e) => `${e.hint} ${e.reveal}`).join(" ");
    expect(all).not.toMatch(/loot box|jackpot|wager|bet now|buy rarity/i);
  });

  it("five chapters, each with trail clues", () => {
    expect(STORY_CHAPTERS).toHaveLength(5);
    for (let c = 1; c <= 5; c++) expect(trailForChapter(c).length).toBeGreaterThanOrEqual(2);
    expect(chapterForProgress(0)).toBe(1);
    expect(chapterForProgress(100)).toBe(5);
    expect(unlockedChapters([])).toEqual([]);
    expect(unlockedChapters(["living", "hope"])).toEqual([1, 2]);
    expect(unlockedChapters([...LEGACY_ROOMS])).toEqual([1, 2, 3, 4, 5]);
    expect(unlockedChapters(["bogus", "living", "living"])).toEqual([1]);
  });

  it("4444 has four pattern clues and HOPE prompts teach", () => {
    expect(FOUR_FOURS).toHaveLength(4);
    expect(new Set(FOUR_FOURS.map((f) => f.id)).size).toBe(4);
    expect(HOPE_EGG_PROMPTS.length).toBeGreaterThanOrEqual(4);
  });

  it("achievements and karma are deterministic and deduped", () => {
    expect(achievementsFor([], [])).toEqual([]);
    const earned = achievementsFor(
      ["4444", "kindness-ledger", "follow-blue"],
      ["living", "hope", "school", "language"],
    );
    expect(earned).toContain("4444");
    expect(earned).toContain("kindness-keeper");
    expect(earned).toContain("bridge-builder");
    expect(karmaForAchievements(["4444", "4444", "unknown"])).toBe(44);
    expect(karmaForAchievements(LEGACY_ACHIEVEMENTS.map((a) => a.id))).toBe(
      LEGACY_ACHIEVEMENTS.reduce((s, a) => s + a.karma, 0),
    );
  });

  it("progress summary gives one gentle next hint, ignores junk", () => {
    const start = legacyProgress([], []);
    expect(start.eggsFound).toBe(0);
    expect(start.nextHint).toContain("blue thread");
    const done = legacyProgress(
      LEGACY_EGGS.map((e) => e.id),
      [...LEGACY_ROOMS],
    );
    expect(done.eggsFound).toBe(LEGACY_EGGS.length);
    expect(done.chaptersUnlocked).toEqual([1, 2, 3, 4, 5]);
    expect(done.nextHint).toContain("loved");
    expect(legacyProgress(["bogus"], ["bogus"]).eggsFound).toBe(0);
  });

  it("time capsule blocks personal-data patterns and past dates", () => {
    const ok = { title: "For later", message: "Built with love. Follow the blue.", openAfterDay: 100, sealed: true };
    expect(validateTimeCapsule(ok, 50)).toEqual([]);
    expect(capsuleOpen(ok, 50)).toBe(false);
    expect(capsuleOpen(ok, 100)).toBe(true);
    expect(validateTimeCapsule({ ...ok, message: "mail me a@b.com" }, 50)).toContain("email blocked in capsule");
    expect(validateTimeCapsule({ ...ok, message: "call 479-555-0100" }, 50)).toContain("phone pattern blocked in capsule");
    expect(validateTimeCapsule({ ...ok, message: "x".repeat(2001) }, 50)).toContain("message too long");
    expect(validateTimeCapsule({ ...ok, openAfterDay: 10 }, 50)).toContain("open date in the past");
    expect(validateTimeCapsule({ ...ok, title: " ", message: " " }, 50)).toEqual(
      expect.arrayContaining(["title required", "message required"]),
    );
  });

  it("parent controls: safe defaults pass, unsafe combos fail closed", () => {
    expect(validateParentControls(SAFE_PARENT_CONTROLS)).toEqual([]);
    expect(SAFE_PARENT_CONTROLS.familyFeaturesEnabled).toBe(false);
    expect(validateParentControls({ ...SAFE_PARENT_CONTROLS, publicKidProfile: true })).toHaveLength(1);
    expect(validateParentControls({ ...SAFE_PARENT_CONTROLS, adultMinorPrivateContact: true })).toHaveLength(1);
    expect(validateParentControls({ ...SAFE_PARENT_CONTROLS, locationSharing: true })).toHaveLength(1);
    expect(validateParentControls({ ...SAFE_PARENT_CONTROLS, purchasesEnabled: true })).toHaveLength(1);
  });
});

import {
  CHAPTER_CELEBRATIONS,
  cluesForTier,
  EGG_TIERS,
  gentleNextHint,
  PERSON_TRAILS,
  personTrail,
  progressMap,
  STARTER_EGGS,
} from "./legacy-easter-eggs";

describe("easier bigger more eggs", () => {
  it("starter tier is easy and covers every room", () => {
    expect(EGG_TIERS.map((t) => t.tier)).toEqual(["starter", "guided", "deep"]);
    expect(STARTER_EGGS).toHaveLength(LEGACY_ROOMS.length);
    expect(gentleNextHint([])).toMatch(/big blue sparkle/);
    expect(gentleNextHint([...LEGACY_ROOMS])).toMatch(/whole blue trail/);
  });
  it("per-person trails, first names/symbols only, all tiers", () => {
    expect(PERSON_TRAILS.length).toBeGreaterThanOrEqual(7);
    for (const p of PERSON_TRAILS) {
      expect(p.clues).toHaveLength(3);
      expect(new Set(p.clues.map((c) => c.tier)).size).toBe(3);
      expect(JSON.stringify(p)).not.toMatch(/@|\d{3}[- ]\d{3}[- ]\d{4}|years old|age \d/i);
    }
    expect(personTrail("Kaylee")?.symbol).toBe("blue thread");
    expect(personTrail("Luna")?.symbol).toBe("moon");
    expect(cluesForTier("starter").length).toBe(PERSON_TRAILS.length);
  });
  it("celebrations and progress map", () => {
    expect(CHAPTER_CELEBRATIONS).toHaveLength(5);
    expect(CHAPTER_CELEBRATIONS[0].karma).toBe(44);
    const map = progressMap(["living"]);
    expect(map).toHaveLength(LEGACY_ROOMS.length);
    expect(map[0].visited).toBe(true);
    expect(map[0].personClues.length).toBeGreaterThan(0);
  });
});

import {
  DAD_DAILY_NOTES,
  DAD_LEGACY_LETTER,
  DAD_LESSONS,
  DAD_LETTERS,
  DAD_MILESTONES,
  DAD_MODE_DISCLOSURE,
  dadModeVaultExport,
  dadNoteForDay,
  eggCoverageAudit,
  SAFE_DAD_MODE_CONTROLS,
  validateDadModeControls,
} from "./legacy-easter-eggs";

describe("dad mode legacy experience", () => {
  it("HOPE is disclosed AI, never impersonating Dad", () => {
    expect(DAD_MODE_DISCLOSURE).toMatch(/AI guide, not Dad/);
    expect(DAD_LEGACY_LETTER.lines.join(" ")).toMatch(/Follow the blue/);
    expect(DAD_LEGACY_LETTER.lines.join(" ")).toMatch(/One family\. One vision\. One legacy/);
  });
  it("dad letters per person trail, milestones generic, daily notes rotate", () => {
    expect(DAD_LETTERS).toHaveLength(PERSON_TRAILS.length);
    for (const l of DAD_LETTERS) {
      expect(l.letter).toMatch(/carried by HOPE/);
      expect(JSON.stringify(l)).not.toMatch(/@|years old|age \d|born/i);
    }
    expect(DAD_MILESTONES.map((m) => m.id)).toEqual(
      expect.arrayContaining(["first-day-school", "hard-day", "proud-moment", "birthday", "graduation", "miss-you"]),
    );
    expect(dadNoteForDay(0)).toBe(DAD_DAILY_NOTES[0]);
    expect(dadNoteForDay(DAD_DAILY_NOTES.length)).toBe(DAD_DAILY_NOTES[0]);
    expect(DAD_LESSONS.length).toBeGreaterThanOrEqual(6);
  });
  it("coverage audit: enough eggs for years, all tiers per person/room", () => {
    const audit = eggCoverageAudit();
    expect(audit.errors).toEqual([]);
    expect(audit.totalFindable).toBeGreaterThanOrEqual(100);
    expect(audit.byTier.starter).toBeGreaterThan(0);
    expect(audit.byTier.guided).toBeGreaterThan(0);
    expect(audit.byTier.deep).toBeGreaterThan(0);
  });
  it("guardian controls fail closed, vault export stores nothing", () => {
    expect(validateDadModeControls(SAFE_DAD_MODE_CONTROLS)).toEqual([]);
    expect(validateDadModeControls({ ...SAFE_DAD_MODE_CONTROLS, guardianApproved: false })).toHaveLength(1);
    expect(validateDadModeControls({ ...SAFE_DAD_MODE_CONTROLS, publicKidProfile: true })).toHaveLength(1);
    expect(validateDadModeControls({ ...SAFE_DAD_MODE_CONTROLS, locationSharing: true })).toHaveLength(1);
    expect(validateDadModeControls({ ...SAFE_DAD_MODE_CONTROLS, storesDataInPreview: true })).toHaveLength(1);
    expect(dadModeVaultExport().storesData).toBe(false);
  });
});
