import { utcDayStamp } from "./gaming-fairness";
import { SKY444T_TOKEN } from "./sky444t-treasury";

export const HABIT_LOOPS_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Daily wheel prizes, streak chests, boss-goal contributions, and leaderboard badges move in-app SKY444T utility credits on the sandbox ledger. They are not cash, not a lottery ticket with fiat value, and not a verified charitable donation.`;

export const DAILY_WHEEL_SLICES = [
  { id: "sky-10", label: "+10 SKY444T", kind: "tokens", amount: 10, weight: 22, color: "#00ff9d" },
  { id: "sky-25", label: "+25 SKY444T", kind: "tokens", amount: 25, weight: 18, color: "#22d3ee" },
  { id: "sky-50", label: "+50 SKY444T", kind: "tokens", amount: 50, weight: 12, color: "#f59e0b" },
  { id: "xp-100", label: "+100 XP", kind: "xp", amount: 100, weight: 18, color: "#a78bfa" },
  { id: "shop-coupon-10", label: "10% Super Shop Coupon", kind: "coupon", amount: 10, weight: 12, color: "#fb7185" },
  { id: "raffle-entry", label: "Free Charity Date Raffle Entry", kind: "raffle", amount: 1, weight: 10, color: "#f472b6" },
  { id: "impact-boost-2x", label: "2x Charity Impact Boost", kind: "boost", amount: 2, weight: 8, color: "#34d399" },
] as const;

export type DailyWheelSliceId = (typeof DAILY_WHEEL_SLICES)[number]["id"];
export type DailyWheelSlice = (typeof DAILY_WHEEL_SLICES)[number];

export const STREAK_FREEZE_COST_SKY444T = 25;
export const STREAK_CHESTS = [
  { day: 1, sky444t: 10, xp: 20, couponBps: 0, raffleEntries: 0, boostHours: 0, label: "Spark chest" },
  { day: 2, sky444t: 15, xp: 30, couponBps: 0, raffleEntries: 0, boostHours: 0, label: "Kindling chest" },
  { day: 3, sky444t: 25, xp: 40, couponBps: 0, raffleEntries: 0, boostHours: 0, label: "Ember chest" },
  { day: 4, sky444t: 0, xp: 50, couponBps: 1000, raffleEntries: 0, boostHours: 0, label: "Coupon chest" },
  { day: 5, sky444t: 40, xp: 60, couponBps: 0, raffleEntries: 0, boostHours: 0, label: "Flare chest" },
  { day: 6, sky444t: 20, xp: 80, couponBps: 0, raffleEntries: 1, boostHours: 0, label: "Raffle chest" },
  { day: 7, sky444t: 100, xp: 150, couponBps: 0, raffleEntries: 0, boostHours: 24, label: "Legend chest" },
] as const;

export const BOSS_GOAL_TARGET_SKY444T = 50_000;
export const BOSS_GOAL_CAUSES = [
  { id: "clean-water", label: "Clean Water", summary: "Community SKY444T routed toward clean-water campaigns." },
  { id: "stem", label: "STEM", summary: "Community SKY444T routed toward STEM education campaigns." },
  { id: "housing", label: "Housing", summary: "Community SKY444T routed toward housing-support campaigns." },
] as const;

export const BOSS_PERK_XP_MULTIPLIER = 2;
export const BOSS_FLASH_SALE_BPS = 1500;
export const BOSS_FLASH_SALE_HOURS = 24;

export const LEADERBOARD_TABS = [
  { id: "donors", label: "Top Charity Donors", unit: "SKY444T" },
  { id: "tippers", label: "Biggest Spoils & Tippers", unit: "SKY444T" },
  { id: "gamers", label: "Top Charity Gamers", unit: "pts" },
  { id: "hosts", label: "Top Lounge & Board Hosts", unit: "threads" },
] as const;

export type LeaderboardTabId = (typeof LEADERBOARD_TABS)[number]["id"];

export const LEAGUES = [
  { id: "bronze", label: "Bronze", minScore: 0 },
  { id: "silver", label: "Silver", minScore: 50 },
  { id: "gold", label: "Gold", minScore: 200 },
  { id: "diamond", label: "Diamond", minScore: 500 },
  { id: "legend", label: "4444 Legend", minScore: 1500 },
] as const;

export type LeagueId = (typeof LEAGUES)[number]["id"];

export const PROFILE_FRAME_BADGES = [
  { id: "legend", label: "Legend", summary: "Reached the 4444 Legend weekly league." },
  { id: "diamond", label: "Diamond", summary: "Reached the Diamond weekly league." },
  { id: "top-tipper", label: "Top Tipper", summary: "Led the weekly Biggest Spoils & Tippers board." },
  { id: "charity-champion", label: "Charity Champion", summary: "Led the weekly Top Charity Donors board." },
  { id: "meme-coin", label: "Meme Coin", summary: "Sent a confirmed DOGE or TRUMP community tip." },
] as const;

export type ProfileFrameBadgeId = (typeof PROFILE_FRAME_BADGES)[number]["id"];

export const TICKER_KINDS = [
  "big-win",
  "big-spoil",
  "date-raffle",
  "board",
  "litty",
  "charity-milestone",
  "boss-goal",
] as const;

export type TickerKind = (typeof TICKER_KINDS)[number];

export function utcWeekStamp(date = new Date()) {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() - day + 1);
  return utc.toISOString().slice(0, 10);
}

export function utcWeekEnd(weekStamp: string) {
  const start = new Date(`${weekStamp}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() + 7);
  return start;
}

export function previousUtcDay(dayStamp: string) {
  const date = new Date(`${dayStamp}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function daysBetweenUtc(fromDay: string, toDay: string) {
  const from = Date.parse(`${fromDay}T00:00:00.000Z`);
  const to = Date.parse(`${toDay}T00:00:00.000Z`);
  return Math.round((to - from) / 86_400_000);
}

export function leagueFromScore(score: number): (typeof LEAGUES)[number] {
  let current: (typeof LEAGUES)[number] = LEAGUES[0];
  for (const league of LEAGUES) {
    if (score >= league.minScore) current = league;
  }
  return current;
}

export function pickWeightedSlice(roll: number): DailyWheelSlice {
  const total = DAILY_WHEEL_SLICES.reduce((sum, slice) => sum + slice.weight, 0);
  let cursor = ((roll % total) + total) % total;
  for (const slice of DAILY_WHEEL_SLICES) {
    if (cursor < slice.weight) return slice;
    cursor -= slice.weight;
  }
  return DAILY_WHEEL_SLICES[0];
}

export function sliceIndex(sliceId: string) {
  return Math.max(0, DAILY_WHEEL_SLICES.findIndex((slice) => slice.id === sliceId));
}

export function bossCauseForWeek(weekStamp: string) {
  const weekNumber = Math.floor(Date.parse(`${weekStamp}T00:00:00.000Z`) / 86_400_000 / 7);
  return BOSS_GOAL_CAUSES[Math.abs(weekNumber) % BOSS_GOAL_CAUSES.length];
}

export function chestCycle(streak: number) {
  if (streak < 1) return { cycle: 0, day: 0 };
  return { cycle: Math.floor((streak - 1) / 7), day: ((streak - 1) % 7) + 1 };
}

export function isLeaderboardTab(value: string): value is LeaderboardTabId {
  return LEADERBOARD_TABS.some((tab) => tab.id === value);
}

export { utcDayStamp };
