import { utcDayStamp } from "./gaming-fairness";

export const ENGAGEMENT_RANKS = [
  { id: "initiate", label: "Initiate", minXp: 0 },
  { id: "cipher", label: "Cipher", minXp: 100 },
  { id: "operator", label: "Operator", minXp: 300 },
  { id: "netrunner", label: "Netrunner", minXp: 700 },
  { id: "architect", label: "Architect", minXp: 1500 },
  { id: "legend", label: "Legend", minXp: 3000 },
] as const;

export type EngagementRankId = (typeof ENGAGEMENT_RANKS)[number]["id"];

export const ENGAGEMENT_XP = {
  dailySignIn: 15,
  boardPost: 12,
  boardReply: 8,
  boardReact: 2,
  schoolLesson: 20,
  schoolQuiz: 30,
  charityWager: 10,
  gamingPlay: 8,
  marketplaceShop: 15,
  languagePractice: 10,
} as const;

export type EngagementAction = keyof typeof ENGAGEMENT_XP;

export const ENGAGEMENT_BADGES = [
  { id: "first-flame", title: "First Flame", summary: "Started a daily ecosystem streak." },
  { id: "week-fire", title: "Week Fire", summary: "Held a 7-day streak." },
  { id: "cipher-rank", title: "Cipher Rank", summary: "Reached Cipher." },
  { id: "board-voice", title: "Board Voice", summary: "Posted or replied on a lawful board." },
  { id: "school-spark", title: "School Spark", summary: "Completed a Sky School lesson or quiz." },
  { id: "arcade-pulse", title: "Arcade Pulse", summary: "Played a charity arcade round." },
  { id: "shop-runner", title: "Shop Runner", summary: "Completed a sandbox Super Shop checkout." },
  { id: "language-spark", title: "Language Spark", summary: "Practiced in Language Exchange." },
] as const;

export type EngagementBadgeId = (typeof ENGAGEMENT_BADGES)[number]["id"];

export const DAILY_QUESTS = [
  {
    id: "signin",
    title: "Daily handshake",
    summary: "Sign in with PGP and keep the streak alive.",
    href: "/dashboard",
    action: "dailySignIn" as const,
    target: 1,
    baseReward: 8,
  },
  {
    id: "boards",
    title: "Board signal",
    summary: "Post or reply on /boards.",
    href: "/boards",
    action: "boardPost" as const,
    target: 1,
    baseReward: 10,
  },
  {
    id: "school",
    title: "Study loop",
    summary: "Complete a Sky School lesson or quiz.",
    href: "/sky-school",
    action: "schoolLesson" as const,
    target: 1,
    baseReward: 12,
  },
  {
    id: "arcade",
    title: "Charity arcade",
    summary: "Play /gaming or place a Charity Wager.",
    href: "/gaming",
    action: "charityWager" as const,
    target: 1,
    baseReward: 10,
  },
  {
    id: "explore",
    title: "Shop or speak",
    summary: "Checkout on /marketplace or practice in Language Exchange.",
    href: "/marketplace",
    action: "marketplaceShop" as const,
    target: 1,
    baseReward: 10,
  },
] as const;

export type DailyQuestId = (typeof DAILY_QUESTS)[number]["id"];

export const BOARD_REACTIONS = ["++", "fire", "based", "charity"] as const;
export type BoardReaction = (typeof BOARD_REACTIONS)[number];

export const WAGER_PRESET_CHIPS = [1, 2, 5, 10, 50, 100, 250] as const;
export const WAGER_MAX_AMOUNT = 500;

export function rankFromXp(xp: number) {
  const safe = Math.max(0, Math.floor(xp));
  let current: (typeof ENGAGEMENT_RANKS)[number] = ENGAGEMENT_RANKS[0];
  for (const rank of ENGAGEMENT_RANKS) {
    if (safe >= rank.minXp) current = rank;
  }
  const index = ENGAGEMENT_RANKS.findIndex((rank) => rank.id === current.id);
  const next = ENGAGEMENT_RANKS[index + 1] ?? null;
  const floor = current.minXp;
  const ceiling = next?.minXp ?? current.minXp;
  const span = Math.max(1, ceiling - floor);
  const progress = next ? Math.min(100, Math.round(((safe - floor) / span) * 100)) : 100;
  return {
    rank: current,
    next,
    xp: safe,
    xpIntoRank: safe - floor,
    xpForNext: next ? ceiling - safe : 0,
    progress,
  };
}

export function streakMultiplier(streak: number): number {
  if (streak >= 14) return 3;
  if (streak >= 7) return 2;
  if (streak >= 3) return 1.5;
  return 1;
}

export function applyStreakMultiplier(base: number, streak: number): number {
  return Math.max(1, Math.round(base * streakMultiplier(streak)));
}

export function daysBetweenUtc(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function nextStreak(currentStreak: number, lastActiveDay: string | null, today = utcDayStamp()): number {
  if (lastActiveDay === today) return Math.max(1, currentStreak);
  if (lastActiveDay && daysBetweenUtc(lastActiveDay, today) === 1) return currentStreak + 1;
  return 1;
}

export function questMatchesAction(questId: DailyQuestId, action: EngagementAction): boolean {
  if (questId === "signin") return action === "dailySignIn";
  if (questId === "boards") return action === "boardPost" || action === "boardReply";
  if (questId === "school") return action === "schoolLesson" || action === "schoolQuiz";
  if (questId === "arcade") return action === "charityWager" || action === "gamingPlay";
  if (questId === "explore") return action === "marketplaceShop" || action === "languagePractice";
  return false;
}

export function isBoardReaction(value: string): value is BoardReaction {
  return (BOARD_REACTIONS as readonly string[]).includes(value);
}

export function isDailyQuestId(value: string): value is DailyQuestId {
  return DAILY_QUESTS.some((quest) => quest.id === value);
}

export { utcDayStamp };
