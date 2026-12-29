/**
 * Casual skill games for Sprint 92.
 * These are replayable puzzles and arcade loops, not wagering games.
 * Cabinet names stay original: falling-block, five-letter daily, and tap-flyer loops.
 */

import { utcDayStamp } from "./gaming-fairness";

export const CASUAL_PLAY_DISCLAIMER =
  "Casual skill games award demo chips with $0 cash value, plus optional sandbox SKY444T testnet credits and charity XP for signed-in players. Guests can play every game and refill demo chips for free. Scores are sanity-checked on the server. No cash-out.";

export const CASUAL_GAME_IDS = [
  "stack",
  "2048",
  "snake",
  "flap",
  "match3",
  "runner",
  "word",
  "trivia",
  "mines",
  "hilo",
  "dice",
] as const;

export type CasualGameId = (typeof CASUAL_GAME_IDS)[number];

export type CasualGameDef = {
  id: CasualGameId;
  title: string;
  blurb: string;
  href: string;
  maxScore: number;
  minDurationMs: number;
  maxDurationMs: number;
  maxScorePerSecond: number;
  milestone: number;
  daily: boolean;
};

export const CASUAL_GAMES: CasualGameDef[] = [
  { id: "stack", title: "Sky Stack", blurb: "Drop, rotate, and clear rows in a falling-block puzzle.", href: "/play/stack", maxScore: 250_000, minDurationMs: 2_000, maxDurationMs: 45 * 60_000, maxScorePerSecond: 400, milestone: 800, daily: true },
  { id: "2048", title: "2048", blurb: "Slide tiles, merge equals, and chase a bigger board.", href: "/play/2048", maxScore: 500_000, minDurationMs: 2_000, maxDurationMs: 45 * 60_000, maxScorePerSecond: 800, milestone: 1024, daily: true },
  { id: "snake", title: "Neon Snake", blurb: "Steer, eat, grow, and keep the combo alive.", href: "/play/snake", maxScore: 20_000, minDurationMs: 1_500, maxDurationMs: 30 * 60_000, maxScorePerSecond: 40, milestone: 40, daily: true },
  { id: "flap", title: "Tap Flyer", blurb: "Tap to thread the gaps. One more try is always close.", href: "/play/flap", maxScore: 5_000, minDurationMs: 1_000, maxDurationMs: 20 * 60_000, maxScorePerSecond: 8, milestone: 10, daily: true },
  { id: "match3", title: "Gem Cascade", blurb: "Swap gems, chain matches, and ride the cascade combo.", href: "/play/match3", maxScore: 200_000, minDurationMs: 2_000, maxDurationMs: 30 * 60_000, maxScorePerSecond: 500, milestone: 1500, daily: true },
  { id: "runner", title: "Sky Dash", blurb: "Jump, duck, and keep the endless run going.", href: "/play/runner", maxScore: 100_000, minDurationMs: 1_500, maxDurationMs: 30 * 60_000, maxScorePerSecond: 80, milestone: 400, daily: true },
  { id: "word", title: "Daily Word", blurb: "Guess the five-letter word. Everyone shares today's puzzle.", href: "/play/word", maxScore: 1_000, minDurationMs: 1_000, maxDurationMs: 30 * 60_000, maxScorePerSecond: 1_000, milestone: 400, daily: true },
  { id: "trivia", title: "Sky Quiz", blurb: "Crypto and DevOps trivia tied to Sky School lessons.", href: "/play/trivia", maxScore: 2_000, minDurationMs: 3_000, maxDurationMs: 20 * 60_000, maxScorePerSecond: 400, milestone: 600, daily: true },
  { id: "mines", title: "Sky Sweep", blurb: "Clear the minefield. Flag, reveal, and finish the board.", href: "/play/mines", maxScore: 8_000, minDurationMs: 2_000, maxDurationMs: 20 * 60_000, maxScorePerSecond: 200, milestone: 400, daily: true },
  { id: "hilo", title: "Hi-Lo Climb", blurb: "Call higher or lower and keep the streak climbing.", href: "/play/hilo", maxScore: 4_000, minDurationMs: 1_500, maxDurationMs: 15 * 60_000, maxScorePerSecond: 120, milestone: 240, daily: true },
  { id: "dice", title: "Sky Dice", blurb: "Hold, reroll, and chase a daily dice target.", href: "/play/dice", maxScore: 3_000, minDurationMs: 1_500, maxDurationMs: 15 * 60_000, maxScorePerSecond: 150, milestone: 180, daily: true },
];

export const CASUAL_ACHIEVEMENTS = [
  { id: "first-run", title: "First Run", blurb: "Finish any Quick Play game." },
  { id: "combo-8", title: "Combo Spark", blurb: "Reach an 8-hit combo." },
  { id: "daily-clear", title: "Daily Clear", blurb: "Finish today's shared challenge." },
  { id: "streak-3", title: "Three-Day Spark", blurb: "Play Quick Play three days in a row." },
  { id: "play-four", title: "Cabinet Hopper", blurb: "Finish four different Quick Play games." },
  { id: "play-all", title: "Full Cabinet", blurb: "Finish every Quick Play game." },
  { id: "personal-best", title: "New Best", blurb: "Beat your personal best." },
  { id: "milestone", title: "Milestone", blurb: "Hit a game milestone score." },
] as const;

export type CasualAchievementId = (typeof CASUAL_ACHIEVEMENTS)[number]["id"];

export const CASUAL_REWARD_DAILY_CAP = 12;
export const CASUAL_REWARD_PER_RUN = 1;
export const CASUAL_CHARITY_XP_PER_RUN = 4;
export const CASUAL_SUBMIT_WINDOW_MS = 60 * 60 * 1000;
export const CASUAL_SUBMIT_MAX_PER_WINDOW = 40;
export const CASUAL_DEMO_CHIP_START = 80;
export const CASUAL_DEMO_CHIP_REFILL = 80;
export const CASUAL_DEMO_CHIP_CAP = 400;

export function demoChipsForRun(input: { score: number; daily: boolean; streak: number; beatBest: boolean }): number {
  if (input.score <= 0) return 2;
  const streakBonus = Math.min(20, Math.max(0, input.streak) * 2);
  return Math.min(40, 4 + (input.daily ? 8 : 0) + streakBonus + (input.beatBest ? 4 : 0));
}

export function isCasualGameId(value: string): value is CasualGameId {
  return (CASUAL_GAME_IDS as readonly string[]).includes(value);
}

export function casualGameById(id: string): CasualGameDef | undefined {
  return CASUAL_GAMES.find((game) => game.id === id);
}

export function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function dailyChallengeSeed(gameId: string, day = utcDayStamp()): number {
  return hashSeed(`sky-quick-play:${gameId}:${day}`);
}

export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function weekStamp(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export type ScoreSubmission = {
  gameId: string;
  score: number;
  durationMs: number;
  combo: number;
  moves: number;
};

export function validateCasualScore(input: ScoreSubmission): { ok: true } | { ok: false; reason: string } {
  const game = casualGameById(input.gameId);
  if (!game) return { ok: false, reason: "Unknown game." };
  if (!Number.isInteger(input.score) || input.score < 0) return { ok: false, reason: "Score must be a whole number." };
  if (input.score > game.maxScore) return { ok: false, reason: "Score is above the sanity bound for this game." };
  if (!Number.isInteger(input.durationMs) || input.durationMs < 0) return { ok: false, reason: "Duration is invalid." };
  if (input.durationMs > game.maxDurationMs) return { ok: false, reason: "Run lasted longer than the allowed window." };
  if (input.score > 0 && input.durationMs < game.minDurationMs) return { ok: false, reason: "Run finished too quickly for that score." };
  if (!Number.isInteger(input.combo) || input.combo < 0 || input.combo > 10_000) return { ok: false, reason: "Combo is out of range." };
  if (!Number.isInteger(input.moves) || input.moves < 0 || input.moves > 100_000) return { ok: false, reason: "Move count is out of range." };
  const seconds = Math.max(1, input.durationMs / 1000);
  if (input.score / seconds > game.maxScorePerSecond) return { ok: false, reason: "Score rose faster than this game allows." };
  if (game.id === "word" && input.score > 0 && (input.moves < 1 || input.moves > 6)) {
    return { ok: false, reason: "Daily Word accepts one to six guesses." };
  }
  if (game.id === "trivia" && input.moves > 12) return { ok: false, reason: "Sky Quiz accepts at most twelve answers." };
  if (game.id === "mines" && input.moves > 200) return { ok: false, reason: "Sky Sweep accepts a bounded number of reveals." };
  if (game.id === "hilo" && input.moves > 80) return { ok: false, reason: "Hi-Lo Climb accepts a bounded streak." };
  if (game.id === "dice" && (input.moves < 1 || input.moves > 24)) return { ok: false, reason: "Sky Dice accepts one to twenty-four rolls." };
  return { ok: true };
}

export function rewardForScore(gameId: string, score: number, daily: boolean): { sky444t: number; charityXp: number } {
  const game = casualGameById(gameId);
  if (!game || score <= 0) return { sky444t: 0, charityXp: 0 };
  const sky444t = score >= game.milestone ? CASUAL_REWARD_PER_RUN + (daily ? 1 : 0) : CASUAL_REWARD_PER_RUN;
  const charityXp = CASUAL_CHARITY_XP_PER_RUN + (score >= game.milestone ? 4 : 0) + (daily ? 2 : 0);
  return { sky444t: Math.min(3, sky444t), charityXp };
}

export const DAILY_WORD_ANSWERS = [
  "brave", "charm", "delta", "eagle", "faith", "glint", "honey", "ivory", "jolly", "karma",
  "lemon", "maple", "noble", "ocean", "pearl", "quest", "rider", "solar", "tiger", "ultra",
  "vivid", "whale", "xenon", "yacht", "zesty", "amber", "bloom", "coral", "drift", "ember",
  "frost", "grove", "haste", "inlet", "jewel", "kneel", "lunar", "mirth", "north", "orbit",
  "pride", "quilt", "raven", "spark", "trace", "unity", "vapor", "wheat", "yield", "zonal",
  "block", "chain", "token", "share", "learn", "build", "cloud", "stack", "pulse", "proof",
] as const;

export const DAILY_WORD_ALLOWED = new Set<string>([
  ...DAILY_WORD_ANSWERS,
  "about", "other", "their", "there", "which", "would", "could", "after", "first", "those",
  "where", "these", "think", "great", "still", "every", "found", "might", "world", "house",
  "place", "right", "small", "large", "sound", "light", "water", "earth", "heart", "night",
  "plant", "power", "story", "point", "study", "group", "music", "paper", "river", "stone",
  "table", "voice", "young", "green", "black", "white", "happy", "smile", "dream", "peace",
  "apple", "bread", "chair", "dance", "early", "field", "giant", "human", "image", "judge",
  "knife", "layer", "money", "never", "offer", "party", "queen", "radio", "sheep", "train",
  "uncle", "video", "watch", "youth", "zebra", "angel", "beach", "candy", "diary", "event",
  "fruit", "glass", "horse", "index", "juice", "kayak", "lunch", "metal", "nurse", "olive",
  "piano", "quiet", "robot", "salad", "toast", "urban", "visit", "woman", "xerox", "yearn",
  "nodes", "proof", "vault", "login", "guest", "score", "combo", "daily", "badge", "streak",
]);

export function dailyWordForDay(day = utcDayStamp()): string {
  const rng = mulberry32(dailyChallengeSeed("word", day));
  return DAILY_WORD_ANSWERS[Math.floor(rng() * DAILY_WORD_ANSWERS.length)]!;
}

export type WordMark = "correct" | "present" | "absent";

export function scoreDailyWordGuess(answer: string, guess: string): WordMark[] {
  const marks: WordMark[] = Array.from({ length: 5 }, () => "absent");
  const remaining = answer.split("");
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === answer[i]) {
      marks[i] = "correct";
      remaining[i] = "";
    }
  }
  for (let i = 0; i < 5; i += 1) {
    if (marks[i] === "correct") continue;
    const idx = remaining.indexOf(guess[i] ?? "");
    if (idx >= 0) {
      marks[i] = "present";
      remaining[idx] = "";
    }
  }
  return marks;
}

export function dailyWordScore(won: boolean, guesses: number, durationMs: number): number {
  if (!won) return Math.max(0, 80 - guesses * 10);
  const guessBonus = Math.max(0, 7 - guesses) * 120;
  const timeBonus = Math.max(0, 180 - Math.floor(durationMs / 1000));
  return Math.min(1000, 280 + guessBonus + timeBonus);
}

export type TriviaItem = {
  id: string;
  topic: "crypto" | "devops" | "school";
  prompt: string;
  options: string[];
  correctIndex: number;
};

export const SKY_QUIZ_QUESTIONS: TriviaItem[] = [
  { id: "q1", topic: "crypto", prompt: "SKY444T in this app is best described as:", options: ["A cash payout token", "A $0-value Sepolia sandbox credit", "A bank deposit"], correctIndex: 1 },
  { id: "q2", topic: "crypto", prompt: "A seed phrase should be:", options: ["Pasted into support chat", "Kept offline and private", "Posted on a board"], correctIndex: 1 },
  { id: "q3", topic: "devops", prompt: "A fail-closed financial flag means:", options: ["Guess a default payout", "Refuse the money movement", "Retry forever"], correctIndex: 1 },
  { id: "q4", topic: "devops", prompt: "Health checks should report:", options: ["Invented uptime", "Real process readiness", "User passwords"], correctIndex: 1 },
  { id: "q5", topic: "school", prompt: "Sky School guests can:", options: ["Browse lessons", "Issue someone else's certificate", "Move SKY444T"], correctIndex: 0 },
  { id: "q6", topic: "crypto", prompt: "Provably fair rounds disclose:", options: ["Only the payout", "Server seed hash, then the seed after settle", "The house password"], correctIndex: 1 },
  { id: "q7", topic: "devops", prompt: "Migrations should be:", options: ["Edited in place after ship", "Sequential and additive", "Dropped weekly"], correctIndex: 1 },
  { id: "q8", topic: "school", prompt: "HOPE AI without a provider key should:", options: ["Hallucinate a win", "Return an honest fallback", "Ask for a private key"], correctIndex: 1 },
  { id: "q9", topic: "crypto", prompt: "Charity arcade talk on this site stays:", options: ["Real-money casino play", "Sandbox play credit only", "A bank wire"], correctIndex: 1 },
  { id: "q10", topic: "devops", prompt: "Anonymous callers may:", options: ["Move another user's SKY444T", "Read public catalogs", "Issue certificates"], correctIndex: 1 },
  { id: "q11", topic: "school", prompt: "A grounded tutor answers from:", options: ["Random tweets", "The published lesson text", "Private DMs"], correctIndex: 1 },
  { id: "q12", topic: "crypto", prompt: "Prompting an assistant with a private key is:", options: ["Required", "Unsafe and forbidden", "A study streak bonus"], correctIndex: 1 },
];

export function pickDailyTrivia(day = utcDayStamp(), count = 8): TriviaItem[] {
  const pool = [...SKY_QUIZ_QUESTIONS];
  const rng = mulberry32(dailyChallengeSeed("trivia", day));
  const picked: TriviaItem[] = [];
  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    picked.push(pool.splice(index, 1)[0]!);
  }
  return picked;
}

export function publicTriviaItem(question: TriviaItem) {
  return { id: question.id, topic: question.topic, prompt: question.prompt, options: question.options };
}

export function triviaRunScore(correct: number, total: number, maxCombo: number): number {
  return Math.min(2000, correct * 150 + Math.max(0, maxCombo - 1) * 40 + (correct === total ? 200 : 0));
}
