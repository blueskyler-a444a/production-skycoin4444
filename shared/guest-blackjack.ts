/** Provably fair guest blackjack. Digest-driven shoe, standard 3:2 rules. */

export const BLACKJACK_DECKS = 6;
export const BLACKJACK_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const BLACKJACK_SUITS = ["♠", "♥", "♦", "♣"] as const;

export type BlackjackRank = (typeof BLACKJACK_RANKS)[number];
export type BlackjackSuit = (typeof BLACKJACK_SUITS)[number];
export type BlackjackCard = { rank: BlackjackRank; suit: BlackjackSuit; id: string };
export type BlackjackPhase = "idle" | "player" | "dealer" | "settled";
export type BlackjackOutcome = "blackjack" | "win" | "push" | "lose" | "bust";

export type BlackjackHand = {
  cards: BlackjackCard[];
  wager: number;
  doubled: boolean;
  stood: boolean;
  busted: boolean;
  blackjack: boolean;
  fromSplit: boolean;
};

export type BlackjackTable = {
  phase: BlackjackPhase;
  shoe: BlackjackCard[];
  cursor: number;
  dealer: BlackjackCard[];
  hands: BlackjackHand[];
  activeHand: number;
  hideHole: boolean;
  insuranceOffered: boolean;
};

export function cardValue(rank: BlackjackRank) {
  if (rank === "A") return 11;
  if (rank === "K" || rank === "Q" || rank === "J" || rank === "10") return 10;
  return Number(rank);
}

export function handTotal(cards: BlackjackCard[]) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardValue(card.rank);
    if (card.rank === "A") aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 && total <= 21 };
}

export function isBlackjack(cards: BlackjackCard[]) {
  return cards.length === 2 && handTotal(cards).total === 21;
}

export function isPair(cards: BlackjackCard[]) {
  return cards.length === 2 && cardValue(cards[0]!.rank) === cardValue(cards[1]!.rank);
}

export function buildShoe(decks = BLACKJACK_DECKS): BlackjackCard[] {
  const shoe: BlackjackCard[] = [];
  for (let deck = 0; deck < decks; deck += 1) {
    for (const suit of BLACKJACK_SUITS) {
      for (const rank of BLACKJACK_RANKS) {
        shoe.push({ rank, suit, id: `${deck}-${suit}-${rank}` });
      }
    }
  }
  return shoe;
}

export function shuffleShoe(shoe: BlackjackCard[], entropy: string) {
  const next = shoe.map((card) => ({ ...card }));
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

export function emptyTable(): BlackjackTable {
  return {
    phase: "idle",
    shoe: [],
    cursor: 0,
    dealer: [],
    hands: [],
    activeHand: 0,
    hideHole: true,
    insuranceOffered: false,
  };
}

function draw(table: BlackjackTable) {
  const card = table.shoe[table.cursor];
  if (!card) throw new Error("The shoe is empty.");
  table.cursor += 1;
  return card;
}

export function dealBlackjack(table: BlackjackTable, shoe: BlackjackCard[], wager: number): BlackjackTable {
  const next: BlackjackTable = {
    ...emptyTable(),
    phase: "player",
    shoe,
    hideHole: true,
  };
  const player = [draw(next), draw(next)];
  const dealer = [draw(next), draw(next)];
  const playerBj = isBlackjack(player);
  const dealerBj = isBlackjack(dealer);
  next.dealer = dealer;
  next.hands = [{
    cards: player,
    wager,
    doubled: false,
    stood: playerBj,
    busted: false,
    blackjack: playerBj,
    fromSplit: false,
  }];
  if (playerBj || dealerBj) {
    next.hideHole = false;
    next.phase = "settled";
    next.hands[0]!.stood = true;
  }
  return next;
}

function currentHand(table: BlackjackTable) {
  return table.hands[table.activeHand] ?? null;
}

function advanceOrDealer(table: BlackjackTable) {
  const remaining = table.hands.findIndex((hand, index) => index > table.activeHand && !hand.stood && !hand.busted);
  if (remaining >= 0) {
    table.activeHand = remaining;
    table.phase = "player";
    return table;
  }
  return playDealer(table);
}

export function hitBlackjack(table: BlackjackTable): BlackjackTable {
  if (table.phase !== "player") throw new Error("Hit is only available on your turn.");
  const next = cloneTable(table);
  const hand = currentHand(next);
  if (!hand || hand.stood || hand.busted) throw new Error("This hand is already finished.");
  hand.cards.push(draw(next));
  const total = handTotal(hand.cards).total;
  if (total > 21) {
    hand.busted = true;
    hand.stood = true;
    return advanceOrDealer(next);
  }
  if (total === 21) {
    hand.stood = true;
    return advanceOrDealer(next);
  }
  return next;
}

export function standBlackjack(table: BlackjackTable): BlackjackTable {
  if (table.phase !== "player") throw new Error("Stand is only available on your turn.");
  const next = cloneTable(table);
  const hand = currentHand(next);
  if (!hand) throw new Error("No active hand.");
  hand.stood = true;
  return advanceOrDealer(next);
}

export function doubleBlackjack(table: BlackjackTable): BlackjackTable {
  if (table.phase !== "player") throw new Error("Double is only available on your turn.");
  const next = cloneTable(table);
  const hand = currentHand(next);
  if (!hand || hand.cards.length !== 2 || hand.doubled) throw new Error("Double is only available on the first two cards.");
  hand.wager *= 2;
  hand.doubled = true;
  hand.cards.push(draw(next));
  const total = handTotal(hand.cards).total;
  hand.busted = total > 21;
  hand.stood = true;
  return advanceOrDealer(next);
}

export function splitBlackjack(table: BlackjackTable): BlackjackTable {
  if (table.phase !== "player") throw new Error("Split is only available on your turn.");
  const next = cloneTable(table);
  const hand = currentHand(next);
  if (!hand || !isPair(hand.cards) || next.hands.length > 1) throw new Error("Split needs a matching pair and one unused split.");
  const [first, second] = hand.cards;
  const left: BlackjackHand = {
    cards: [first!, draw(next)],
    wager: hand.wager,
    doubled: false,
    stood: false,
    busted: false,
    blackjack: false,
    fromSplit: true,
  };
  const right: BlackjackHand = {
    cards: [second!, draw(next)],
    wager: hand.wager,
    doubled: false,
    stood: false,
    busted: false,
    blackjack: false,
    fromSplit: true,
  };
  if (handTotal(left.cards).total === 21) left.stood = true;
  if (handTotal(right.cards).total === 21) right.stood = true;
  next.hands = [left, right];
  next.activeHand = left.stood ? 1 : 0;
  if (left.stood && right.stood) return playDealer(next);
  return next;
}

export function playDealer(table: BlackjackTable): BlackjackTable {
  const next = cloneTable(table);
  next.hideHole = false;
  next.phase = "dealer";
  const anyLive = next.hands.some((hand) => !hand.busted);
  if (anyLive) {
    while (handTotal(next.dealer).total < 17) {
      next.dealer.push(draw(next));
    }
  }
  next.phase = "settled";
  return next;
}

export function settleBlackjackHand(hand: BlackjackHand, dealer: BlackjackCard[]) {
  const player = handTotal(hand.cards).total;
  const house = handTotal(dealer).total;
  const dealerBj = isBlackjack(dealer);
  if (hand.blackjack && !hand.fromSplit) {
    if (dealerBj) return { outcome: "push" as const, payout: hand.wager, profit: 0 };
    const profit = Math.floor((hand.wager * 3) / 2);
    return { outcome: "blackjack" as const, payout: hand.wager + profit, profit };
  }
  if (hand.busted || player > 21) return { outcome: "bust" as const, payout: 0, profit: -hand.wager };
  if (dealerBj) return { outcome: "lose" as const, payout: 0, profit: -hand.wager };
  if (house > 21 || player > house) return { outcome: "win" as const, payout: hand.wager * 2, profit: hand.wager };
  if (player === house) return { outcome: "push" as const, payout: hand.wager, profit: 0 };
  return { outcome: "lose" as const, payout: 0, profit: -hand.wager };
}

export function settleBlackjackTable(table: BlackjackTable) {
  return table.hands.map((hand) => ({ hand, ...settleBlackjackHand(hand, table.dealer) }));
}

export function publicBlackjackView(table: BlackjackTable) {
  const dealerCards = table.hideHole && table.dealer.length > 0
    ? [table.dealer[0]!, { rank: "A" as const, suit: "♠" as const, id: "hole" }]
    : table.dealer;
  const visibleDealer = table.hideHole ? table.dealer.slice(0, 1) : table.dealer;
  return {
    phase: table.phase,
    hideHole: table.hideHole,
    dealer: visibleDealer,
    dealerHoleHidden: table.hideHole,
    dealerTotal: table.hideHole ? handTotal(visibleDealer).total : handTotal(table.dealer).total,
    dealerSoft: table.hideHole ? false : handTotal(table.dealer).soft,
    hands: table.hands.map((hand) => ({
      ...hand,
      total: handTotal(hand.cards).total,
      soft: handTotal(hand.cards).soft,
    })),
    activeHand: table.activeHand,
    canHit: table.phase === "player",
    canStand: table.phase === "player",
    canDouble: table.phase === "player" && (table.hands[table.activeHand]?.cards.length ?? 0) === 2,
    canSplit: table.phase === "player" && table.hands.length === 1 && isPair(table.hands[0]?.cards ?? []),
    settlements: table.phase === "settled" ? settleBlackjackTable(table) : [],
    placeholderDealer: dealerCards,
  };
}

function cloneTable(table: BlackjackTable): BlackjackTable {
  return {
    ...table,
    shoe: table.shoe.map((card) => ({ ...card })),
    dealer: table.dealer.map((card) => ({ ...card })),
    hands: table.hands.map((hand) => ({ ...hand, cards: hand.cards.map((card) => ({ ...card })) })),
  };
}
