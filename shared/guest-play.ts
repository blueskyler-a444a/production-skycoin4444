import { SKY444T_TOKEN } from "./sky444t-treasury";
import { pickWeightedSlice } from "./habit-loops";
import {
  crashPointFromDigest,
  digestToRoll,
  isPlinkoRisk,
  plinkoPathFromDigest,
  type PlinkoRisk,
} from "./sprint81-fair";
import { utcDayStamp } from "./gaming-fairness";

export const GUEST_PLAY_STORAGE_KEY = "skycoin4444.guest.play";
export const GUEST_PLAY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const GUEST_PLAY_STARTING_CHIPS = 200;
export const GUEST_PLAY_DAILY_REFILL = 1000;
export const GUEST_PLAY_REFILL_AMOUNT = 1000;
export const GUEST_PLAY_CHIP_CAP = 10_000;
export const GUEST_PLAY_MIN_WAGER = 1;
export const GUEST_PLAY_MAX_WAGER = 50;
export const GUEST_PLAY_DEFAULT_DAILY_CAP = 250;
export const GUEST_PLAY_DEFAULT_SESSION_MINUTES = 30;
export const GUEST_PLAY_JACKPOT_SEED = 444;
export const GUEST_PLAY_ACTIONS_PER_MINUTE = 120;

export const GUEST_PLAY_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Guest demo chips have zero cash value, cannot be cashed out, and never convert into SKY444T. Real SKY444T sandbox wagers stay behind PGP sign-in, 18+ confirmation, and ENABLE_FINANCIAL_FEATURES.`;

export const GUEST_PLAY_RESPONSIBLE =
  "Play for fun with demo chips. Optional session and daily reminders never block the next hand. Take a break whenever you want. This is not real-money gambling.";

export const GUEST_PLAY_GAMES = [
  "blackjack",
  "crash",
  "plinko",
  "dice",
  "coinflip",
  "slots",
  "slots-5",
  "roulette",
  "video-poker",
  "mines",
  "limbo",
  "hilo",
  "keno",
  "towers",
  "wheel",
  "diamonds",
  "charity-dice",
  "charity-wheel",
  "charity-coinflip",
  "charity-highlow",
  "charity-raffle",
  "daily-wheel",
] as const;

export type GuestPlayGame = (typeof GUEST_PLAY_GAMES)[number];

export const GUEST_ARCADE_CATALOG = [
  { id: "blackjack", title: "Blackjack", href: "/game/blackjack", blurb: "Felt table, 3:2 blackjack, Hit Stand Double Split.", featured: true },
  { id: "video-poker", title: "Jacks or Better", href: "/game/video-poker", blurb: "Hold, draw, paytable, and double-or-nothing.", featured: false },
  { id: "roulette", title: "European Roulette", href: "/game/roulette", blurb: "Animated wheel with inside and outside chip bets.", featured: false },
  { id: "slots", title: "Casino Slots", href: "/game/slots", blurb: "3-reel and 5-reel skins with a demo charity pot.", featured: false },
  { id: "crash", title: "SkyCrash", href: "/game/crash", blurb: "Ride the rocket and cash out before it flies away.", featured: false },
  { id: "plinko", title: "Neon Plinko", href: "/game/plinko", blurb: "Drop a ball through pegs into multiplier buckets.", featured: false },
  { id: "dice", title: "Dice", href: "/game/dice", blurb: "Call over or under with a one-tap roll.", featured: false },
  { id: "coinflip", title: "Coin Flip", href: "/game/coinflip", blurb: "Heads or tails, instant reveal.", featured: false },
  { id: "mines", title: "Mines", href: "/game/mines", blurb: "Clear gems and cash out before a mine.", featured: false },
  { id: "limbo", title: "Limbo", href: "/game/limbo", blurb: "Beat the target multiplier.", featured: false },
  { id: "hilo", title: "Hi-Lo", href: "/game/hilo", blurb: "Call higher or lower and ride the streak.", featured: false },
  { id: "keno", title: "Keno", href: "/game/keno", blurb: "Pick numbers and match the draw.", featured: false },
  { id: "towers", title: "Dragon Tower", href: "/game/towers", blurb: "Climb rows and cash out before a trap.", featured: false },
  { id: "wheel", title: "Multiplier Wheel", href: "/game/wheel", blurb: "Spin a risk wheel for demo multipliers.", featured: false },
  { id: "diamonds", title: "Diamonds", href: "/game/diamonds", blurb: "Match gem colors on a five-stone draw.", featured: false },
  { id: "daily-wheel", title: "Daily Wheel", href: "/spin", blurb: "One free demo spin every UTC day.", featured: false },
  { id: "doge-moon", title: "Doge to the Moon", href: "/game/doge-moon", blurb: "Crash variant with original Shiba-style art. Demo chips only.", featured: false },
  { id: "doge-flip", title: "Doge Coin Flip", href: "/game/doge-flip", blurb: "Coin-flip skin. Demo chips only.", featured: false },
  { id: "doge-plinko", title: "Doge Plinko", href: "/game/doge-plinko", blurb: "Plinko skin. Demo chips only.", featured: false },
  { id: "trump-flip", title: "Meme Coin Flip", href: "/game/trump-flip", blurb: "Generic coin-flip skin. No likeness or logos.", featured: false },
  { id: "trump-plinko", title: "Meme Coin Plinko", href: "/game/trump-plinko", blurb: "Generic Plinko skin. Demo chips only.", featured: false },
] as const;

export const GUEST_PLAY_ACHIEVEMENTS = [
  { id: "first-deal", title: "First Deal", summary: "Finished a guest blackjack hand." },
  { id: "natural-21", title: "Natural 21", summary: "Hit a guest blackjack." },
  { id: "hot-streak", title: "Hot Streak", summary: "Won three guest rounds in a row." },
  { id: "arcade-regular", title: "Arcade Regular", summary: "Played five different guest games." },
  { id: "poker-jacks", title: "Jacks or Better", summary: "Hit a paying video poker hand." },
  { id: "roulette-straight", title: "Straight Up", summary: "Hit a straight European roulette number." },
  { id: "tournament-gold", title: "Daily Gold", summary: "Finished first in a daily guest tournament." },
  { id: "tournament-silver", title: "Daily Silver", summary: "Finished second in a daily guest tournament." },
  { id: "tournament-bronze", title: "Daily Bronze", summary: "Finished third in a daily guest tournament." },
] as const;

export type GuestPlayAchievementId = (typeof GUEST_PLAY_ACHIEVEMENTS)[number]["id"];

export function isGuestPlayGame(value: string): value is GuestPlayGame {
  return (GUEST_PLAY_GAMES as readonly string[]).includes(value);
}

export function guestHandleFromNonce(nonce: string) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 2166136261;
  for (let i = 0; i < nonce.length; i += 1) {
    hash ^= nonce.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = "Guest-";
  for (let i = 0; i < 4; i += 1) {
    out += alphabet[Math.abs(hash + i * 17) % alphabet.length];
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  }
  return out;
}

export function clampGuestWager(wager: number) {
  if (!Number.isInteger(wager)) return null;
  if (wager < GUEST_PLAY_MIN_WAGER || wager > GUEST_PLAY_MAX_WAGER) return null;
  return wager;
}

export function guestNeedsChipRefill(chips: number) {
  return Math.max(0, chips) < GUEST_PLAY_MAX_WAGER;
}

export function refillGuestChips(chips: number, refillDay: string | null, today = utcDayStamp()) {
  const safeChips = Math.max(0, chips);
  if (refillDay === today) return { chips: safeChips, refillDay: today, refilled: false };
  const topped = safeChips < GUEST_PLAY_REFILL_AMOUNT ? GUEST_PLAY_REFILL_AMOUNT : safeChips;
  return { chips: Math.min(GUEST_PLAY_CHIP_CAP, topped), refillDay: today, refilled: topped !== safeChips };
}

export function grantGuestChipRefill(chips: number) {
  const safeChips = Math.max(0, chips);
  if (!guestNeedsChipRefill(safeChips)) return { chips: safeChips, refilled: false };
  return { chips: Math.min(GUEST_PLAY_CHIP_CAP, Math.max(safeChips, GUEST_PLAY_REFILL_AMOUNT)), refilled: true };
}

export function nearMissNote(game: string, outcome: string, won: boolean) {
  if (won) return null;
  if (game === "dice" || game === "charity-dice" || game === "charity-highlow") {
    const value = Number((outcome.split(":")[1] ?? "").replace(/\D/g, ""));
    if (value === 49 || value === 50 || value === 51) return "Near miss — one pip off the line.";
  }
  if (game === "roulette" && /:(1|2|3|34|35|36)$/.test(outcome)) return "Near miss — the ball settled on the rim of your call.";
  if (game === "slots" && outcome.includes("near")) return "Near miss — two matching reels locked in.";
  if (game === "crash" && outcome.includes("1.0")) return "Near miss — the rocket left just after launch.";
  if (game === "blackjack" && outcome.includes("lose")) return "Close hand — the dealer edged it.";
  if (game === "video-poker" && outcome.includes("none")) return "Near miss — one card off a paying hand.";
  if ((game === "slots" || game === "slots-5") && outcome.includes("near")) return "Near miss — matching reels locked in.";
  return null;
}

export function resolveGuestDice(roll: number, pick?: string) {
  const value = (roll % 100) + 1;
  const under = pick === "under";
  const won = under ? value < 50 : value > 50;
  return { outcome: `dice:${value}:${under ? "under" : "over"}`, won, payoutMultiplier: 1.9, value };
}

export function resolveGuestCoin(roll: number, pick?: string) {
  const side = roll % 2 === 0 ? "heads" : "tails";
  return { outcome: `coinflip:${side}`, won: (pick || "heads") === side, payoutMultiplier: 1.9, side };
}

export function resolveGuestWheel(roll: number) {
  const slots = ["charity", "retry", "boost", "charity", "miss", "win", "miss", "boost"] as const;
  const slot = slots[roll % slots.length]!;
  return { outcome: `wheel:${slot}`, won: slot === "win" || slot === "boost", payoutMultiplier: slot === "boost" ? 2.4 : 1.8, slot };
}

export function resolveGuestHighLow(roll: number, pick?: string) {
  const value = (roll % 100) + 1;
  const pickHigh = pick !== "low";
  const won = pickHigh ? value >= 50 : value < 50;
  return { outcome: `highlow:${value}:${pickHigh ? "high" : "low"}`, won, payoutMultiplier: 1.9, value };
}

export function resolveGuestRaffle(roll: number) {
  const ticket = roll % 1000;
  return { outcome: `raffle:${ticket}`, won: ticket % 17 === 0, payoutMultiplier: 8, ticket };
}

const SLOT_SYMBOLS = ["7", "BAR", "SKY", "♥", "★"] as const;

export function resolveGuestSlots(digest: string) {
  const reels = [0, 1, 2].map((index) => SLOT_SYMBOLS[digestToRoll(digest.slice(index * 8, index * 8 + 8) || digest) % SLOT_SYMBOLS.length]!);
  const won = reels[0] === reels[1] && reels[1] === reels[2];
  const near = !won && (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]);
  const payoutMultiplier = won ? (reels[0] === "7" ? 8 : 4) : 0;
  return { outcome: `slots:${reels.join("-")}${near ? ":near" : ""}`, won, payoutMultiplier, reels, near };
}

export function resolveGuestRoulette(roll: number, pick?: string) {
  const number = roll % 37;
  const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const color = number === 0 ? "green" : reds.has(number) ? "red" : "black";
  const choice = (pick || "red").toLowerCase();
  const won = choice === String(number) || choice === color;
  const payoutMultiplier = choice === String(number) ? 35 : 2;
  return { outcome: `roulette:${number}:${color}`, won, payoutMultiplier: won ? payoutMultiplier : 0, number, color };
}

export function resolveGuestCrash(digest: string, cashoutAt: number) {
  const crashPoint = crashPointFromDigest(digest);
  const target = Math.max(1.01, Math.min(100, cashoutAt));
  const won = target < crashPoint;
  return {
    outcome: `crash:${crashPoint.toFixed(2)}:${won ? target.toFixed(2) : "bust"}`,
    won,
    payoutMultiplier: won ? target : 0,
    crashPoint,
    cashoutAt: won ? target : 0,
  };
}

export function resolveGuestPlinko(digest: string, risk: string, rows?: number) {
  const safeRisk: PlinkoRisk = isPlinkoRisk(risk) ? risk : "medium";
  const path = plinkoPathFromDigest(digest, safeRisk, rows);
  return { outcome: `plinko:${path.rows}:${path.bucket}:${path.multiplier}`, won: path.multiplier >= 1, payoutMultiplier: path.multiplier, ...path, risk: safeRisk };
}

export function resolveGuestDailyWheel(roll: number) {
  const slice = pickWeightedSlice(roll);
  return { outcome: `daily-wheel:${slice.id}`, won: true, payoutMultiplier: 0, slice, demoChips: Math.max(8, Math.min(40, slice.amount || 12)) };
}

export function guestPayout(wager: number, multiplier: number) {
  if (multiplier <= 0) return 0;
  return Math.max(0, Math.floor(wager * multiplier));
}
