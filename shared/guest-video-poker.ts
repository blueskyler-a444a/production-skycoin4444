/** Jacks-or-Better video poker. Digest-shuffled 52-card deck, 9/6 paytable. */

export const POKER_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const POKER_SUITS = ["♠", "♥", "♦", "♣"] as const;
export const POKER_HIGH_RANKS = new Set(["J", "Q", "K", "A"]);

export type PokerRank = (typeof POKER_RANKS)[number];
export type PokerSuit = (typeof POKER_SUITS)[number];
export type PokerCard = { rank: PokerRank; suit: PokerSuit; id: string };
export type PokerPhase = "idle" | "hold" | "double" | "settled";

export type VideoPokerHandRank =
  | "royal-flush"
  | "straight-flush"
  | "four-kind"
  | "full-house"
  | "flush"
  | "straight"
  | "three-kind"
  | "two-pair"
  | "jacks-or-better"
  | "none";

export type VideoPokerTable = {
  phase: PokerPhase;
  deck: PokerCard[];
  cursor: number;
  cards: PokerCard[];
  held: boolean[];
  wager: number;
  rank: VideoPokerHandRank;
  payout: number;
  doubleCard: PokerCard | null;
  doubleGuess: "red" | "black" | null;
};

export const VIDEO_POKER_PAYTABLE: Record<VideoPokerHandRank, number> = {
  "royal-flush": 800,
  "straight-flush": 50,
  "four-kind": 25,
  "full-house": 9,
  flush: 6,
  straight: 4,
  "three-kind": 3,
  "two-pair": 2,
  "jacks-or-better": 1,
  none: 0,
};

export const VIDEO_POKER_PAYTABLE_ROWS = [
  { rank: "royal-flush" as const, label: "Royal flush", pays: 800 },
  { rank: "straight-flush" as const, label: "Straight flush", pays: 50 },
  { rank: "four-kind" as const, label: "Four of a kind", pays: 25 },
  { rank: "full-house" as const, label: "Full house", pays: 9 },
  { rank: "flush" as const, label: "Flush", pays: 6 },
  { rank: "straight" as const, label: "Straight", pays: 4 },
  { rank: "three-kind" as const, label: "Three of a kind", pays: 3 },
  { rank: "two-pair" as const, label: "Two pair", pays: 2 },
  { rank: "jacks-or-better" as const, label: "Jacks or better", pays: 1 },
];

const RANK_VALUE: Record<PokerRank, number> = {
  A: 14, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, J: 11, Q: 12, K: 13,
};

export function emptyVideoPokerTable(): VideoPokerTable {
  return {
    phase: "idle",
    deck: [],
    cursor: 0,
    cards: [],
    held: [false, false, false, false, false],
    wager: 0,
    rank: "none",
    payout: 0,
    doubleCard: null,
    doubleGuess: null,
  };
}

export function buildPokerDeck(): PokerCard[] {
  const deck: PokerCard[] = [];
  for (const suit of POKER_SUITS) {
    for (const rank of POKER_RANKS) {
      deck.push({ rank, suit, id: `${suit}${rank}` });
    }
  }
  return deck;
}

export function shufflePokerDeck(deck: PokerCard[], entropy: string) {
  const next = deck.map((card) => ({ ...card }));
  let cursor = 0;
  const take = () => {
    const slice = entropy.slice(cursor, cursor + 8) || entropy.slice(0, 8);
    cursor = (cursor + 8) % Math.max(8, entropy.length);
    return Number.parseInt(slice, 16) >>> 0;
  };
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = take() % (i + 1);
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

function rankCounts(cards: PokerCard[]) {
  const counts = new Map<PokerRank, number>();
  for (const card of cards) counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  return counts;
}

function isFlush(cards: PokerCard[]) {
  return cards.every((card) => card.suit === cards[0]!.suit);
}

function uniqueSortedValues(cards: PokerCard[]) {
  return [...new Set(cards.map((card) => RANK_VALUE[card.rank]))].sort((a, b) => a - b);
}

function isStraight(cards: PokerCard[]) {
  const values = uniqueSortedValues(cards);
  if (values.length !== 5) return false;
  if (values[4]! - values[0]! === 4) return true;
  return values[0] === 2 && values[1] === 3 && values[2] === 4 && values[3] === 5 && values[4] === 14;
}

function isRoyal(cards: PokerCard[]) {
  const values = uniqueSortedValues(cards);
  return values.length === 5 && values[0] === 10 && values[4] === 14 && isFlush(cards) && isStraight(cards);
}

export function evaluateVideoPoker(cards: PokerCard[]): { rank: VideoPokerHandRank; multiplier: number; label: string } {
  if (cards.length !== 5) return { rank: "none", multiplier: 0, label: "Incomplete hand" };
  const counts = [...rankCounts(cards).values()].sort((a, b) => b - a);
  const flush = isFlush(cards);
  const straight = isStraight(cards);
  if (isRoyal(cards)) return { rank: "royal-flush", multiplier: VIDEO_POKER_PAYTABLE["royal-flush"], label: "Royal flush" };
  if (flush && straight) return { rank: "straight-flush", multiplier: VIDEO_POKER_PAYTABLE["straight-flush"], label: "Straight flush" };
  if (counts[0] === 4) return { rank: "four-kind", multiplier: VIDEO_POKER_PAYTABLE["four-kind"], label: "Four of a kind" };
  if (counts[0] === 3 && counts[1] === 2) return { rank: "full-house", multiplier: VIDEO_POKER_PAYTABLE["full-house"], label: "Full house" };
  if (flush) return { rank: "flush", multiplier: VIDEO_POKER_PAYTABLE.flush, label: "Flush" };
  if (straight) return { rank: "straight", multiplier: VIDEO_POKER_PAYTABLE.straight, label: "Straight" };
  if (counts[0] === 3) return { rank: "three-kind", multiplier: VIDEO_POKER_PAYTABLE["three-kind"], label: "Three of a kind" };
  if (counts[0] === 2 && counts[1] === 2) return { rank: "two-pair", multiplier: VIDEO_POKER_PAYTABLE["two-pair"], label: "Two pair" };
  if (counts[0] === 2) {
    const pairRank = [...rankCounts(cards).entries()].find(([, count]) => count === 2)?.[0];
    if (pairRank && POKER_HIGH_RANKS.has(pairRank)) {
      return { rank: "jacks-or-better", multiplier: VIDEO_POKER_PAYTABLE["jacks-or-better"], label: "Jacks or better" };
    }
  }
  return { rank: "none", multiplier: 0, label: "No win" };
}

export function pokerPayout(wager: number, multiplier: number) {
  if (multiplier <= 0) return 0;
  return Math.max(0, Math.floor(wager * multiplier));
}

export function dealVideoPoker(deck: PokerCard[], wager: number): VideoPokerTable {
  const table = emptyVideoPokerTable();
  table.phase = "hold";
  table.deck = deck;
  table.wager = wager;
  table.cards = deck.slice(0, 5);
  table.cursor = 5;
  table.held = [false, false, false, false, false];
  return table;
}

export function drawVideoPoker(table: VideoPokerTable, held: boolean[]): VideoPokerTable {
  if (table.phase !== "hold") throw new Error("Draw is only available after the deal.");
  if (held.length !== 5) throw new Error("Hold five card flags.");
  const next: VideoPokerTable = {
    ...table,
    cards: table.cards.map((card) => ({ ...card })),
    held: held.slice(),
    deck: table.deck.map((card) => ({ ...card })),
  };
  for (let i = 0; i < 5; i += 1) {
    if (next.held[i]) continue;
    const card = next.deck[next.cursor];
    if (!card) throw new Error("The deck is empty.");
    next.cards[i] = card;
    next.cursor += 1;
  }
  const evaluated = evaluateVideoPoker(next.cards);
  next.rank = evaluated.rank;
  next.payout = pokerPayout(next.wager, evaluated.multiplier);
  next.phase = next.payout > 0 ? "double" : "settled";
  return next;
}

export function cardColor(card: PokerCard): "red" | "black" {
  return card.suit === "♥" || card.suit === "♦" ? "red" : "black";
}

export function offerDoubleOrNothing(table: VideoPokerTable): VideoPokerTable {
  if (table.phase !== "double" || table.payout <= 0) throw new Error("Double-or-nothing needs a winning hand.");
  return { ...table, phase: "double" };
}

export function settleDoubleOrNothing(table: VideoPokerTable, guess: "red" | "black"): VideoPokerTable {
  if (table.phase !== "double") throw new Error("Double-or-nothing is not available.");
  const card = table.deck[table.cursor];
  if (!card) throw new Error("The deck is empty.");
  const won = cardColor(card) === guess;
  return {
    ...table,
    cursor: table.cursor + 1,
    doubleCard: card,
    doubleGuess: guess,
    payout: won ? table.payout * 2 : 0,
    phase: "settled",
  };
}

export function collectVideoPoker(table: VideoPokerTable): VideoPokerTable {
  if (table.phase !== "double" && table.phase !== "settled") throw new Error("Collect after the draw.");
  return { ...table, phase: "settled" };
}

export function publicVideoPokerView(table: VideoPokerTable) {
  return {
    phase: table.phase,
    cards: table.cards,
    held: table.held,
    wager: table.wager,
    rank: table.rank,
    label: VIDEO_POKER_PAYTABLE_ROWS.find((row) => row.rank === table.rank)?.label ?? (table.rank === "none" ? "No win" : table.rank),
    payout: table.payout,
    doubleCard: table.doubleCard,
    doubleGuess: table.doubleGuess,
    canHold: table.phase === "hold",
    canDraw: table.phase === "hold",
    canDouble: table.phase === "double" && table.payout > 0,
    canCollect: table.phase === "double" && table.payout > 0,
  };
}
