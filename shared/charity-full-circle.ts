import { COMMUNITY_CAUSES, type CommunityCauseId } from "./good-karma";
import { SKY444T_TOKEN } from "./sky444t-treasury";

export const CHARITY_FULL_CIRCLE_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Impact Points are community recognition on a sandbox ledger. They are not cash, not a donation receipt, and not tax-deductible. Actual charitable donations, when made, are made by the company. Modeled meals, trees, and school supplies are illustrations until admin-entered receipts are published.`;

export const IMPACT_POINT_SOURCES = [
  "game-win",
  "shop-order",
  "tip-roundup",
  "school-lesson",
  "pulse-post",
  "pulse-streak",
  "good-deed",
  "quest",
  "wheel",
  "donate-win",
  "raid",
] as const;

export type ImpactPointSource = (typeof IMPACT_POINT_SOURCES)[number];

export const IMPACT_BASE_POINTS: Record<ImpactPointSource, number> = {
  "game-win": 1,
  "shop-order": 8,
  "tip-roundup": 2,
  "school-lesson": 5,
  "pulse-post": 3,
  "pulse-streak": 4,
  "good-deed": 6,
  quest: 4,
  wheel: 2,
  "donate-win": 5,
  raid: 3,
};

export const IMPACT_DAILY_CAPS: Record<ImpactPointSource, number> = {
  "game-win": 20,
  "shop-order": 40,
  "tip-roundup": 16,
  "school-lesson": 25,
  "pulse-post": 12,
  "pulse-streak": 8,
  "good-deed": 18,
  quest: 24,
  wheel: 6,
  "donate-win": 30,
  raid: 18,
};

export const IMPACT_GLOBAL_DAILY_CAP = 120;
export const IMPACT_EARN_RATE_LIMIT_PER_MINUTE = 12;
export const SHOP_IMPACT_PERCENT = 2;
export const MATCH_HOUR_MULTIPLIER_BPS = 20_000;
export const STREAK_FREEZE_EARN_EVERY = 3;

export const IMPACT_LEVELS = [
  { id: "spark", label: "Spark", minPoints: 0 },
  { id: "beacon", label: "Beacon", minPoints: 100 },
  { id: "guardian-angel", label: "Guardian Angel", minPoints: 500 },
] as const;

export type ImpactLevelId = (typeof IMPACT_LEVELS)[number]["id"];

export const CHARITY_BADGES = [
  { id: "first-drip", label: "First Drip", summary: "Earn the first Impact Point." },
  { id: "good-deed-chain", label: "Good Deed Chain", summary: "Finish a daily Good Deed quest chain." },
  { id: "streak-7", label: "Seven-Day Heart", summary: "Keep a 7-day giving streak." },
  { id: "streak-freeze", label: "Streak Freeze", summary: "Save a giving streak with a freeze." },
  { id: "wheel-spin", label: "Wheel Spinner", summary: "Take the daily Charity Wheel spin." },
  { id: "match-hour", label: "Match Hour", summary: "Earn Impact Points while Match Hour is live." },
  { id: "raid-hero", label: "Raid Hero", summary: "Contribute to a weekly charity raid." },
  { id: "meal-unlock", label: "Meal Unlock", summary: "Help the community pot unlock modeled meals." },
  { id: "tree-unlock", label: "Tree Unlock", summary: "Help the community pot unlock modeled trees." },
  { id: "supply-unlock", label: "Supply Unlock", summary: "Help the community pot unlock modeled school supplies." },
  { id: "beacon", label: "Beacon", summary: "Reach Beacon impact level." },
  { id: "guardian-angel", label: "Guardian Angel", summary: "Reach Guardian Angel impact level." },
] as const;

export type CharityBadgeId = (typeof CHARITY_BADGES)[number]["id"];

export const MONTHLY_GOAL_TIERS = [
  { id: "meals", label: "Modeled meals", unit: "modeled meals", threshold: 400, units: 50, mapX: 18, mapY: 62 },
  { id: "trees", label: "Modeled trees", unit: "modeled trees", threshold: 1200, units: 20, mapX: 48, mapY: 38 },
  { id: "school-supplies", label: "Modeled school supplies", unit: "modeled supply kits", threshold: 2400, units: 40, mapX: 78, mapY: 58 },
] as const;

export type MonthlyGoalTierId = (typeof MONTHLY_GOAL_TIERS)[number]["id"];

export const DAILY_GOOD_DEED_QUESTS = [
  { id: "open-impact", title: "Open the Impact page", summary: "Read where recognition and company gifts are explained.", href: "/impact", source: "quest" as const },
  { id: "spin-wheel", title: "Spin the Charity Wheel", summary: "Take today's free demo spin. No purchase.", href: "/charity", source: "wheel" as const },
  { id: "kind-action", title: "Do one kind action", summary: "Play, learn, post, or tip so the community pot ticks up.", href: "/gaming-for-charity", source: "good-deed" as const },
] as const;

export const CHARITY_WHEEL_SLICES = [
  { id: "spark", label: "1x Spark", multiplierBps: 10_000, weight: 34 },
  { id: "glow", label: "1.5x Glow", multiplierBps: 15_000, weight: 26 },
  { id: "pulse", label: "2x Pulse", multiplierBps: 20_000, weight: 20 },
  { id: "flare", label: "2.5x Flare", multiplierBps: 25_000, weight: 12 },
  { id: "beacon", label: "3x Beacon", multiplierBps: 30_000, weight: 8 },
] as const;

export const WEEKLY_RAID_GOAL = 200;

export type CharityVoteHubHook = {
  available: boolean;
  path: "/vote";
  note: string;
};

export function charityVoteHubHook(voteHubOnMain = false): CharityVoteHubHook {
  return {
    available: voteHubOnMain,
    path: "/vote",
    note: voteHubOnMain
      ? "Monthly charity picks come from the community vote hub."
      : "The /vote hub is not on main yet. Monthly charity picks use this built-in community vote until that hub lands.",
  };
}

export function utcDayStamp(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function utcMonthStamp(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

export function utcWeekStamp(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function daysBetweenUtc(fromDay: string, toDay: string): number {
  const from = Date.parse(`${fromDay}T00:00:00.000Z`);
  const to = Date.parse(`${toDay}T00:00:00.000Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return Number.POSITIVE_INFINITY;
  return Math.round((to - from) / 86_400_000);
}

export function isImpactPointSource(value: string): value is ImpactPointSource {
  return (IMPACT_POINT_SOURCES as readonly string[]).includes(value);
}

export function shopImpactPoints(orderSky444t: number, allocationBps = SHOP_IMPACT_PERCENT * 100): number {
  if (!Number.isFinite(orderSky444t) || orderSky444t <= 0) return 0;
  const fromPercent = Math.max(1, Math.round((orderSky444t * allocationBps) / 10_000));
  return Math.max(IMPACT_BASE_POINTS["shop-order"], fromPercent);
}

export function gameWinDrip(won: boolean): number {
  return won ? IMPACT_BASE_POINTS["game-win"] : 0;
}

export function tipRoundUpImpact(tipAmount: number, roundUpEnabled: boolean): number {
  if (!roundUpEnabled || !Number.isFinite(tipAmount) || tipAmount <= 0) return 0;
  return IMPACT_BASE_POINTS["tip-roundup"];
}

export function applyMultipliers(basePoints: number, multipliersBps: number[]): number {
  if (!Number.isFinite(basePoints) || basePoints <= 0) return 0;
  let value = basePoints;
  for (const bps of multipliersBps) {
    const safe = Number.isFinite(bps) && bps > 0 ? bps : 10_000;
    value = (value * safe) / 10_000;
  }
  return Math.max(0, Math.floor(value));
}

export function applyDailyCap(input: {
  requested: number;
  sourceEarnedToday: number;
  globalEarnedToday: number;
  source: ImpactPointSource;
}): { awarded: number; capped: boolean; remainingSource: number; remainingGlobal: number } {
  const requested = Math.max(0, Math.floor(input.requested));
  const remainingSource = Math.max(0, IMPACT_DAILY_CAPS[input.source] - Math.max(0, input.sourceEarnedToday));
  const remainingGlobal = Math.max(0, IMPACT_GLOBAL_DAILY_CAP - Math.max(0, input.globalEarnedToday));
  const awarded = Math.min(requested, remainingSource, remainingGlobal);
  return {
    awarded,
    capped: awarded < requested,
    remainingSource: remainingSource - awarded,
    remainingGlobal: remainingGlobal - awarded,
  };
}

export function creditImpactPoints(input: {
  source: ImpactPointSource;
  basePoints?: number;
  matchHour?: boolean;
  wheelMultiplierBps?: number;
  sourceEarnedToday: number;
  globalEarnedToday: number;
}): {
  requested: number;
  awarded: number;
  capped: boolean;
  matchHour: boolean;
  wheelMultiplierBps: number;
} {
  const base = input.basePoints ?? IMPACT_BASE_POINTS[input.source];
  const matchBps = input.matchHour ? MATCH_HOUR_MULTIPLIER_BPS : 10_000;
  const wheelBps = input.wheelMultiplierBps && input.wheelMultiplierBps > 0 ? input.wheelMultiplierBps : 10_000;
  const requested = applyMultipliers(base, [matchBps, wheelBps]);
  const capped = applyDailyCap({
    requested,
    sourceEarnedToday: input.sourceEarnedToday,
    globalEarnedToday: input.globalEarnedToday,
    source: input.source,
  });
  return {
    requested,
    awarded: capped.awarded,
    capped: capped.capped,
    matchHour: Boolean(input.matchHour),
    wheelMultiplierBps: wheelBps,
  };
}

export function impactLevelFor(points: number) {
  const safe = Math.max(0, Math.floor(points));
  let current: (typeof IMPACT_LEVELS)[number] = IMPACT_LEVELS[0];
  for (const level of IMPACT_LEVELS) {
    if (safe >= level.minPoints) current = level;
  }
  const next = IMPACT_LEVELS.find((level) => level.minPoints > current.minPoints) ?? null;
  return {
    ...current,
    points: safe,
    nextLabel: next?.label ?? null,
    nextMinPoints: next?.minPoints ?? null,
    progressToNext: next ? Math.min(100, Math.round(((safe - current.minPoints) / (next.minPoints - current.minPoints)) * 100)) : 100,
  };
}

export function unlockedGoalTiers(potPoints: number) {
  const pot = Math.max(0, Math.floor(potPoints));
  return MONTHLY_GOAL_TIERS.map((tier) => ({
    ...tier,
    unlocked: pot >= tier.threshold,
    progress: Math.min(100, Math.round((pot / tier.threshold) * 100)),
    remaining: Math.max(0, tier.threshold - pot),
  }));
}

export function nextGoalTier(potPoints: number) {
  return unlockedGoalTiers(potPoints).find((tier) => !tier.unlocked) ?? null;
}

export function communityPotProgress(potPoints: number) {
  const tiers = unlockedGoalTiers(potPoints);
  const finalTier = MONTHLY_GOAL_TIERS[MONTHLY_GOAL_TIERS.length - 1];
  const pot = Math.max(0, Math.floor(potPoints));
  return {
    pot,
    target: finalTier.threshold,
    percent: Math.min(100, Math.round((pot / finalTier.threshold) * 100)),
    unlockedCount: tiers.filter((tier) => tier.unlocked).length,
    tiers,
    next: nextGoalTier(pot),
  };
}

export function applyGivingStreak(input: {
  lastGiveDay: string | null;
  today: string;
  streak: number;
  freezeAvailable: boolean;
}): { streak: number; freezeUsed: boolean; continued: boolean; broken: boolean } {
  if (!input.lastGiveDay) {
    return { streak: 1, freezeUsed: false, continued: false, broken: false };
  }
  if (input.lastGiveDay === input.today) {
    return { streak: Math.max(1, input.streak), freezeUsed: false, continued: true, broken: false };
  }
  const gap = daysBetweenUtc(input.lastGiveDay, input.today);
  if (gap === 1) {
    return { streak: Math.max(1, input.streak) + 1, freezeUsed: false, continued: true, broken: false };
  }
  if (gap === 2 && input.freezeAvailable) {
    return { streak: Math.max(1, input.streak) + 1, freezeUsed: true, continued: true, broken: false };
  }
  return { streak: 1, freezeUsed: false, continued: false, broken: input.streak > 0 };
}

export function pickWheelSlice(roll: number) {
  const total = CHARITY_WHEEL_SLICES.reduce((sum, slice) => sum + slice.weight, 0);
  let cursor = Math.abs(Math.floor(roll)) % total;
  for (let index = 0; index < CHARITY_WHEEL_SLICES.length; index += 1) {
    const slice = CHARITY_WHEEL_SLICES[index];
    if (cursor < slice.weight) return { slice, index };
    cursor -= slice.weight;
  }
  return { slice: CHARITY_WHEEL_SLICES[0], index: 0 };
}

export function tallyCharityPicks(votes: Array<{ causeId: string }>) {
  const counts = new Map<string, number>();
  for (const cause of COMMUNITY_CAUSES) counts.set(cause.id, 0);
  for (const vote of votes) {
    if (counts.has(vote.causeId)) counts.set(vote.causeId, (counts.get(vote.causeId) ?? 0) + 1);
  }
  const ranked = COMMUNITY_CAUSES.map((cause) => ({
    causeId: cause.id as CommunityCauseId,
    name: cause.name,
    votes: counts.get(cause.id) ?? 0,
  })).sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  return {
    ranked,
    winner: ranked[0] && ranked[0].votes > 0 ? ranked[0] : null,
  };
}

export function badgesForProgress(input: {
  lifetimePoints: number;
  streak: number;
  freezeUsed: boolean;
  questsComplete: boolean;
  wheelSpun: boolean;
  matchHourEarned: boolean;
  raidContributed: boolean;
  potPoints: number;
}): CharityBadgeId[] {
  const badges: CharityBadgeId[] = [];
  if (input.lifetimePoints > 0) badges.push("first-drip");
  if (input.questsComplete) badges.push("good-deed-chain");
  if (input.streak >= 7) badges.push("streak-7");
  if (input.freezeUsed) badges.push("streak-freeze");
  if (input.wheelSpun) badges.push("wheel-spin");
  if (input.matchHourEarned) badges.push("match-hour");
  if (input.raidContributed) badges.push("raid-hero");
  const unlocked = unlockedGoalTiers(input.potPoints);
  if (unlocked.find((tier) => tier.id === "meals")?.unlocked) badges.push("meal-unlock");
  if (unlocked.find((tier) => tier.id === "trees")?.unlocked) badges.push("tree-unlock");
  if (unlocked.find((tier) => tier.id === "school-supplies")?.unlocked) badges.push("supply-unlock");
  const level = impactLevelFor(input.lifetimePoints);
  if (level.id === "beacon" || level.id === "guardian-angel") badges.push("beacon");
  if (level.id === "guardian-angel") badges.push("guardian-angel");
  return badges;
}

export function buildImpactShareText(input: {
  handle: string;
  points: number;
  levelLabel: string;
  origin?: string;
}) {
  const url = `${(input.origin ?? "").replace(/\/$/, "")}/impact`;
  return [
    `@${input.handle} is a ${input.levelLabel} with ${input.points} Impact Points on SKYCOIN4444.`,
    "Impact Points are community recognition. Actual donations are made by the company. Not tax-deductible.",
    url,
  ].join(" ");
}

export function modeledShopImpactLabel(allocationBps: number | null | undefined) {
  const bps = Number(allocationBps);
  const percent = Number.isFinite(bps) && bps > 0 ? bps / 100 : SHOP_IMPACT_PERCENT;
  return `${percent}% community pot · Impact Points, not a cash donation`;
}
