/** Crypto-casino originals that PR #30 does not already ship. Digest-in, outcome-out. */

import { digestToRoll } from "./sprint81-fair";

export const ORIGINALS_HOUSE_EDGE = 0.01;
export const MINES_GRID = 25;
export const KENO_POOL = 40;
export const KENO_DRAW = 10;
export const TOWER_ROWS = 8;
export const DIAMOND_COLORS = ["red", "blue", "green", "yellow", "purple", "cyan", "orange"] as const;
export const WHEEL_RISKS = ["low", "medium", "high"] as const;

export type WheelRisk = (typeof WHEEL_RISKS)[number];
export type DiamondColor = (typeof DIAMOND_COLORS)[number];
export type TowerDifficulty = "easy" | "medium" | "hard";

export const TOWER_LAYOUT: Record<TowerDifficulty, { tiles: number; traps: number }> = {
  easy: { tiles: 4, traps: 1 },
  medium: { tiles: 3, traps: 1 },
  hard: { tiles: 2, traps: 1 },
};

export const WHEEL_SEGMENTS: Record<WheelRisk, number[]> = {
  low: [1.5, 1.2, 1.5, 0, 1.2, 1.5, 1.2, 0, 1.5, 1.2],
  medium: [2, 0, 1.5, 0, 3, 0, 1.5, 0, 2, 0],
  high: [0, 0, 0, 0, 9.9, 0, 0, 0, 0, 0],
};

export const KENO_PAYTABLE: Record<number, number[]> = {
  1: [0, 3.8],
  2: [0, 1.5, 5.5],
  3: [0, 1, 2.6, 12],
  4: [0, 0.5, 1.8, 5, 22],
  5: [0, 0.4, 1.2, 3.5, 12, 40],
  6: [0, 0, 1, 2.5, 6, 18, 70],
  7: [0, 0, 0.5, 2, 5, 12, 30, 100],
  8: [0, 0, 0.4, 1.5, 4, 10, 25, 60, 150],
  9: [0, 0, 0, 1.2, 3, 7, 16, 40, 90, 250],
  10: [0, 0, 0, 1, 2.5, 5, 12, 30, 80, 180, 400],
};

export const DIAMOND_PAYTABLE = {
  five: 50,
  four: 5,
  fullHouse: 4,
  three: 3,
  twoPair: 2,
  pair: 0.1,
  none: 0,
} as const;

function takeEntropy(digest: string, index: number) {
  const start = (index * 8) % Math.max(8, digest.length - 7);
  return Number.parseInt(digest.slice(start, start + 8) || digest.slice(0, 8), 16) >>> 0;
}

export function shuffleIndexes(size: number, digest: string) {
  const items = Array.from({ length: size }, (_, index) => index);
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = takeEntropy(digest, i) % (i + 1);
    const tmp = items[i]!;
    items[i] = items[j]!;
    items[j] = tmp;
  }
  return items;
}

export function minesMultiplier(mineCount: number, safePicks: number) {
  if (safePicks <= 0) return 1;
  let survival = 1;
  for (let i = 0; i < safePicks; i += 1) {
    survival *= (MINES_GRID - mineCount - i) / (MINES_GRID - i);
  }
  if (survival <= 0) return 0;
  return Math.max(1, Math.floor(((1 - ORIGINALS_HOUSE_EDGE) / survival) * 100) / 100);
}

export function placeMines(digest: string, mineCount: number) {
  const count = Math.max(1, Math.min(24, Math.floor(mineCount)));
  return shuffleIndexes(MINES_GRID, digest).slice(0, count).sort((a, b) => a - b);
}

export function limboResultFromDigest(digest: string) {
  const roll = digestToRoll(digest);
  const float = Math.max(roll / 0x1_0000_0000, 1 / 0x1_0000_0000);
  const raw = (1 - ORIGINALS_HOUSE_EDGE) / float;
  return Math.max(1, Math.min(1000, Math.floor(raw * 100) / 100));
}

export function resolveLimbo(digest: string, target: number) {
  const safeTarget = Math.max(1.01, Math.min(1000, target));
  const result = limboResultFromDigest(digest);
  const won = result >= safeTarget;
  return {
    outcome: `limbo:${result.toFixed(2)}:${safeTarget.toFixed(2)}`,
    won,
    payoutMultiplier: won ? safeTarget : 0,
    result,
    target: safeTarget,
  };
}

export type HiLoCard = { rank: number; suit: string; label: string };

const HILO_SUITS = ["♠", "♥", "♦", "♣"];

export function hiloCardFromIndex(index: number): HiLoCard {
  const rank = (index % 13) + 1;
  const suit = HILO_SUITS[Math.floor(index / 13) % 4]!;
  const labels = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  return { rank, suit, label: `${labels[rank - 1]}${suit}` };
}

export function hiloDeck(digest: string) {
  return shuffleIndexes(52, digest).map(hiloCardFromIndex);
}

export function hiloGuessWins(current: HiLoCard, next: HiLoCard, guess: "higher" | "lower") {
  if (guess === "higher") return next.rank > current.rank;
  return next.rank < current.rank;
}

export function hiloStepMultiplier(current: HiLoCard, guess: "higher" | "lower") {
  const favorable = guess === "higher" ? 13 - current.rank : current.rank - 1;
  if (favorable <= 0) return 0;
  return Math.max(1.01, Math.floor(((1 - ORIGINALS_HOUSE_EDGE) * 13) / favorable * 100) / 100);
}

export function drawKeno(digest: string) {
  return shuffleIndexes(KENO_POOL, digest).slice(0, KENO_DRAW).map((value) => value + 1).sort((a, b) => a - b);
}

export function resolveKeno(digest: string, picks: number[]) {
  const unique = [...new Set(picks.filter((value) => Number.isInteger(value) && value >= 1 && value <= KENO_POOL))].sort((a, b) => a - b);
  const drawn = drawKeno(digest);
  const hits = unique.filter((value) => drawn.includes(value)).length;
  const table = KENO_PAYTABLE[unique.length] ?? [0];
  const payoutMultiplier = table[hits] ?? 0;
  return {
    outcome: `keno:${unique.join("-")}:${drawn.join("-")}:${hits}`,
    won: payoutMultiplier > 0,
    payoutMultiplier,
    picks: unique,
    drawn,
    hits,
  };
}

export function placeTowerTraps(digest: string, difficulty: TowerDifficulty) {
  const layout = TOWER_LAYOUT[difficulty];
  return Array.from({ length: TOWER_ROWS }, (_, row) => {
    const order = shuffleIndexes(layout.tiles, `${digest}${row}`);
    return order.slice(0, layout.traps).sort((a, b) => a - b);
  });
}

export function towerMultiplier(difficulty: TowerDifficulty, clearedRows: number) {
  if (clearedRows <= 0) return 1;
  const layout = TOWER_LAYOUT[difficulty];
  const step = (layout.tiles / (layout.tiles - layout.traps)) * (1 - ORIGINALS_HOUSE_EDGE);
  return Math.max(1, Math.floor(step ** clearedRows * 100) / 100);
}

export function resolveWheel(digest: string, risk: WheelRisk) {
  const segments = WHEEL_SEGMENTS[risk];
  const index = digestToRoll(digest) % segments.length;
  const payoutMultiplier = segments[index] ?? 0;
  return {
    outcome: `wheel:${risk}:${index}:${payoutMultiplier}`,
    won: payoutMultiplier > 0,
    payoutMultiplier,
    index,
    risk,
    segments,
  };
}

export function drawDiamonds(digest: string) {
  return Array.from({ length: 5 }, (_, index) => DIAMOND_COLORS[takeEntropy(digest, index) % DIAMOND_COLORS.length]!);
}

export function evaluateDiamonds(gems: DiamondColor[]) {
  const counts = new Map<DiamondColor, number>();
  for (const gem of gems) counts.set(gem, (counts.get(gem) ?? 0) + 1);
  const values = [...counts.values()].sort((a, b) => b - a);
  if (values[0] === 5) return { rank: "five" as const, payoutMultiplier: DIAMOND_PAYTABLE.five };
  if (values[0] === 4) return { rank: "four" as const, payoutMultiplier: DIAMOND_PAYTABLE.four };
  if (values[0] === 3 && values[1] === 2) return { rank: "fullHouse" as const, payoutMultiplier: DIAMOND_PAYTABLE.fullHouse };
  if (values[0] === 3) return { rank: "three" as const, payoutMultiplier: DIAMOND_PAYTABLE.three };
  if (values[0] === 2 && values[1] === 2) return { rank: "twoPair" as const, payoutMultiplier: DIAMOND_PAYTABLE.twoPair };
  if (values[0] === 2) return { rank: "pair" as const, payoutMultiplier: DIAMOND_PAYTABLE.pair };
  return { rank: "none" as const, payoutMultiplier: DIAMOND_PAYTABLE.none };
}

export function resolveDiamonds(digest: string) {
  const gems = drawDiamonds(digest);
  const evaluated = evaluateDiamonds(gems);
  return {
    outcome: `diamonds:${gems.join("-")}:${evaluated.rank}`,
    won: evaluated.payoutMultiplier > 0,
    payoutMultiplier: evaluated.payoutMultiplier,
    gems,
    rank: evaluated.rank,
  };
}

export function isWheelRisk(value: string): value is WheelRisk {
  return (WHEEL_RISKS as readonly string[]).includes(value);
}

export function isTowerDifficulty(value: string): value is TowerDifficulty {
  return value === "easy" || value === "medium" || value === "hard";
}
