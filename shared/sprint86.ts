import { SKY444T_TOKEN } from "./sky444t-treasury";
import { chestCycle, daysBetweenUtc, utcDayStamp, utcWeekEnd, utcWeekStamp } from "./habit-loops";

export const SPRINT86_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Daily streak vault claims, comeback multipliers, weekly season trophies, and return-digest counts use in-app SKY444T testnet credits and charity XP on the sandbox ledger. They are not cash, not a lottery, and not a verified charitable donation.`;

export const STREAK_VAULT_DAYS = [
  { day: 1, sky444t: 12, charityXp: 25, label: "Spark vault" },
  { day: 2, sky444t: 18, charityXp: 40, label: "Kindling vault" },
  { day: 3, sky444t: 28, charityXp: 55, label: "Ember vault" },
  { day: 4, sky444t: 40, charityXp: 75, label: "Flare vault" },
  { day: 5, sky444t: 55, charityXp: 100, label: "Beacon vault" },
  { day: 6, sky444t: 75, charityXp: 130, label: "Comet vault" },
  { day: 7, sky444t: 120, charityXp: 200, label: "Legend vault" },
] as const;

export const SEASON_TROPHY_TABS = [
  { id: "tippers", label: "Top Tipper", trophyId: "top-tipper", unit: "SKY444T" },
  { id: "gamers", label: "Top Gamer", trophyId: "top-gamer", unit: "pts" },
  { id: "learners", label: "Top Learner", trophyId: "top-learner", unit: "lessons" },
  { id: "heroes", label: "Top Charity Hero", trophyId: "top-charity-hero", unit: "impact" },
] as const;

export type SeasonTrophyTabId = (typeof SEASON_TROPHY_TABS)[number]["id"];
export type SeasonTrophyId = (typeof SEASON_TROPHY_TABS)[number]["trophyId"];

export const SEASON_TROPHIES = [
  { id: "top-tipper", label: "Top Tipper", summary: "Led the weekly Top Tipper season board." },
  { id: "top-gamer", label: "Top Gamer", summary: "Led the weekly Top Gamer season board." },
  { id: "top-learner", label: "Top Learner", summary: "Led the weekly Top Learner season board." },
  { id: "top-charity-hero", label: "Top Charity Hero", summary: "Led the weekly Top Charity Hero season board." },
] as const;

export const RETURN_DIGEST_IDLE_MS = 4 * 60 * 60 * 1000;

export function vaultDayForStreak(streak: number) {
  return chestCycle(Math.max(1, streak)).day || 1;
}

export function vaultRewardForDay(day: number) {
  return STREAK_VAULT_DAYS.find((row) => row.day === day) ?? STREAK_VAULT_DAYS[0];
}

export function comebackMultiplier(daysAway: number, freezeUsed = false) {
  if (freezeUsed || daysAway <= 1) return 1;
  if (daysAway === 2) return 1.25;
  if (daysAway === 3) return 1.5;
  if (daysAway <= 7) return 2;
  return 2.5;
}

export function applyComebackMultiplier(base: number, multiplier: number) {
  if (!Number.isFinite(base) || base <= 0) return 0;
  return Math.max(1, Math.round(base * multiplier));
}

export function daysAwayFromLastLogin(lastLoginDay: string | null | undefined, today = utcDayStamp()) {
  if (!lastLoginDay) return 1;
  return Math.max(1, daysBetweenUtc(lastLoginDay, today));
}

export function isSeasonTrophyTab(value: string): value is SeasonTrophyTabId {
  return SEASON_TROPHY_TABS.some((tab) => tab.id === value);
}

export function trophyForTab(tab: SeasonTrophyTabId) {
  return SEASON_TROPHY_TABS.find((row) => row.id === tab)!;
}

export { utcDayStamp, utcWeekEnd, utcWeekStamp };
