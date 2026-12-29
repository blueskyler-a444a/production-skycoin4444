/** European roulette: single-zero wheel, inside and outside bets. */

export const EUROPEAN_WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26] as const;
export const ROULETTE_REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export const ROULETTE_BET_TYPES = [
  "straight",
  "split",
  "street",
  "corner",
  "sixline",
  "red",
  "black",
  "odd",
  "even",
  "low",
  "high",
  "dozen",
  "column",
] as const;

export type RouletteBetType = (typeof ROULETTE_BET_TYPES)[number];
export type RouletteColor = "green" | "red" | "black";

export type RouletteBet = {
  type: RouletteBetType;
  amount: number;
  numbers?: number[];
  index?: number;
};

export type SettledRouletteBet = RouletteBet & { won: boolean; payout: number; multiplier: number };

export function rouletteColor(number: number): RouletteColor {
  if (number === 0) return "green";
  return ROULETTE_REDS.has(number) ? "red" : "black";
}

export function spinEuropeanRoulette(roll: number) {
  const number = roll % 37;
  return { number, color: rouletteColor(number), pocketIndex: EUROPEAN_WHEEL.indexOf(number as (typeof EUROPEAN_WHEEL)[number]) };
}

function uniqueSorted(numbers: number[]) {
  return [...new Set(numbers)].sort((a, b) => a - b);
}

function isStreet(numbers: number[]) {
  const sorted = uniqueSorted(numbers);
  if (sorted.length !== 3) return false;
  if (sorted[0] === 0) return false;
  return sorted[0]! % 3 === 1 && sorted[1] === sorted[0]! + 1 && sorted[2] === sorted[0]! + 2;
}

function neighbors(a: number, b: number) {
  if (a === b) return false;
  if (a === 0 || b === 0) {
    const other = a === 0 ? b : a;
    return other === 1 || other === 2 || other === 3;
  }
  const rowA = Math.ceil(a / 3);
  const rowB = Math.ceil(b / 3);
  const colA = ((a - 1) % 3) + 1;
  const colB = ((b - 1) % 3) + 1;
  return (rowA === rowB && Math.abs(colA - colB) === 1) || (colA === colB && Math.abs(rowA - rowB) === 1);
}

function isCorner(numbers: number[]) {
  const sorted = uniqueSorted(numbers);
  if (sorted.length !== 4 || sorted.includes(0)) return false;
  const [a, b, c, d] = sorted;
  return neighbors(a!, b!) && neighbors(a!, c!) && neighbors(b!, d!) && neighbors(c!, d!) && Math.max(...sorted) - Math.min(...sorted) <= 4;
}

function isSixLine(numbers: number[]) {
  const sorted = uniqueSorted(numbers);
  if (sorted.length !== 6 || sorted.includes(0)) return false;
  return isStreet(sorted.slice(0, 3)) && isStreet(sorted.slice(3)) && sorted[3] === sorted[0]! + 3;
}

export function rouletteBetMultiplier(type: RouletteBetType) {
  if (type === "straight") return 36;
  if (type === "split") return 18;
  if (type === "street") return 12;
  if (type === "corner") return 9;
  if (type === "sixline") return 6;
  if (type === "dozen" || type === "column") return 3;
  return 2;
}

export function validateRouletteBet(bet: RouletteBet) {
  if (!Number.isInteger(bet.amount) || bet.amount < 1) return "Each roulette chip must be a whole demo-chip amount.";
  const numbers = uniqueSorted(bet.numbers ?? []);
  if (numbers.some((value) => !Number.isInteger(value) || value < 0 || value > 36)) return "Roulette numbers must be 0 through 36.";
  if (bet.type === "straight" && numbers.length !== 1) return "A straight bet needs one number.";
  if (bet.type === "split" && (numbers.length !== 2 || !neighbors(numbers[0]!, numbers[1]!))) return "A split bet needs two neighboring numbers.";
  if (bet.type === "street" && !isStreet(numbers)) return "A street bet needs one row of three numbers.";
  if (bet.type === "corner" && !isCorner(numbers)) return "A corner bet needs four touching numbers.";
  if (bet.type === "sixline" && !isSixLine(numbers)) return "A six-line bet needs two neighboring streets.";
  if ((bet.type === "dozen" || bet.type === "column") && ![1, 2, 3].includes(bet.index ?? 0)) return "Dozen and column bets need index 1, 2, or 3.";
  return null;
}

export function rouletteBetWins(bet: RouletteBet, number: number) {
  const color = rouletteColor(number);
  if (bet.type === "straight" || bet.type === "split" || bet.type === "street" || bet.type === "corner" || bet.type === "sixline") {
    return (bet.numbers ?? []).includes(number);
  }
  if (number === 0) return false;
  if (bet.type === "red") return color === "red";
  if (bet.type === "black") return color === "black";
  if (bet.type === "odd") return number % 2 === 1;
  if (bet.type === "even") return number % 2 === 0;
  if (bet.type === "low") return number >= 1 && number <= 18;
  if (bet.type === "high") return number >= 19 && number <= 36;
  if (bet.type === "dozen") {
    const index = bet.index ?? 1;
    return number >= (index - 1) * 12 + 1 && number <= index * 12;
  }
  if (bet.type === "column") {
    const index = bet.index ?? 1;
    return ((number - 1) % 3) + 1 === index;
  }
  return false;
}

export function settleRouletteBets(bets: RouletteBet[], number: number) {
  const settled: SettledRouletteBet[] = bets.map((bet) => {
    const won = rouletteBetWins(bet, number);
    const multiplier = won ? rouletteBetMultiplier(bet.type) : 0;
    return { ...bet, won, multiplier, payout: won ? bet.amount * multiplier : 0 };
  });
  const wager = bets.reduce((sum, bet) => sum + bet.amount, 0);
  const payout = settled.reduce((sum, bet) => sum + bet.payout, 0);
  return { settled, wager, payout, won: payout > 0 };
}

export function totalRouletteWager(bets: RouletteBet[]) {
  return bets.reduce((sum, bet) => sum + bet.amount, 0);
}

export function isRouletteBetType(value: string): value is RouletteBetType {
  return (ROULETTE_BET_TYPES as readonly string[]).includes(value);
}

export function rouletteHotCold(history: number[], take = 3) {
  const counts = Array.from({ length: 37 }, () => 0);
  for (const number of history) {
    if (number >= 0 && number <= 36) counts[number] += 1;
  }
  const ranked = counts
    .map((count, number) => ({ number, count }))
    .sort((a, b) => b.count - a.count || a.number - b.number);
  const hot = ranked.filter((row) => row.count > 0).slice(0, take);
  const cold = [...ranked].sort((a, b) => a.count - b.count || a.number - b.number).slice(0, take);
  return { hot, cold, counts };
}

export const ROULETTE_BOARD_ROWS = Array.from({ length: 12 }, (_, row) => [row * 3 + 1, row * 3 + 2, row * 3 + 3]);
