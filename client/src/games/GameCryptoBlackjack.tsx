import { useMemo, useState } from "react";
import type { CasualGameHandle } from "./types";

type Card = { rank: string; value: number };

function makeDeck(seed: number): Card[] {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const deck = ["♠", "♥", "♦", "♣"].flatMap(() => ranks.map((rank) => ({ rank, value: rank === "A" ? 11 : ["J", "Q", "K"].includes(rank) ? 10 : Number(rank) })));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

function total(hand: Card[]) {
  let score = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter((card) => card.rank === "A").length;
  while (score > 21 && aces > 0) { score -= 10; aces -= 1; }
  return score;
}

export default function GameCryptoBlackjack({ seed, onHud, onFinish }: CasualGameHandle) {
  const deck = useMemo(() => makeDeck(seed), [seed]);
  const [player, setPlayer] = useState<Card[]>([deck[0]!, deck[2]!]);
  const [dealer, setDealer] = useState<Card[]>([deck[1]!, deck[3]!]);
  const [cursor, setCursor] = useState(4);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("Hit or stand. Practice table · no wagers.");
  const [moves, setMoves] = useState(0);

  const settle = (hand: Card[], dealerHand: Card[], moveCount: number) => {
    const p = total(hand), d = total(dealerHand);
    const won = p <= 21 && (d > 21 || p > d);
    const push = p <= 21 && p === d;
    const score = won ? (hand.length === 2 && p === 21 ? 500 : 400) : push ? 100 : 0;
    setDone(true);
    setMessage(won ? `You win the practice hand · ${p} to ${d}.` : push ? `Push · both at ${p}.` : `Dealer wins · ${p} to ${d}.`);
    onHud({ score, combo: won ? 1 : 0, moves: moveCount });
    onFinish({ score, combo: won ? 1 : 0, moves: moveCount });
  };

  const hit = () => {
    if (done) return;
    const next = [...player, deck[cursor]!];
    const nextMoves = moves + 1;
    setPlayer(next);
    setCursor(cursor + 1);
    setMoves(nextMoves);
    const value = total(next);
    onHud({ score: 0, combo: 0, moves: nextMoves });
    if (value > 21) settle(next, dealer, nextMoves);
  };

  const stand = () => {
    if (done) return;
    let hand = [...dealer];
    let index = cursor;
    while (total(hand) < 17 && index < deck.length) { hand.push(deck[index]!); index += 1; }
    settle(player, hand, moves + 1);
    setDealer(hand);
    setCursor(index);
    setMoves(moves + 1);
  };

  const CardRow = ({ label, cards, hideSecond = false }: { label: string; cards: Card[]; hideSecond?: boolean }) => (
    <div className="rounded-xl border border-white/10 p-3" aria-label={`${label} cards`}>
      <p className="mb-2 text-xs uppercase tracking-widest text-white/45">{label} · {hideSecond ? "?" : total(cards)}</p>
      <div className="flex gap-2">{cards.map((card, index) => <span key={index} aria-label={hideSecond && index === 1 ? "Hidden card" : `${card.rank} card`} className="flex h-16 min-w-11 items-center justify-center rounded-lg bg-white px-3 text-xl font-black text-slate-900">{hideSecond && index === 1 ? "?" : card.rank}</span>)}</div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[390px] space-y-3" data-testid="game-crypto-blackjack">
      <p className="text-center text-xs text-amber-200/80">SIMULATED PRACTICE TABLE · NO REAL CRYPTO</p>
      <CardRow label="Dealer" cards={dealer} hideSecond={!done} />
      <CardRow label="You" cards={player} />
      <p role="status" className="min-h-6 text-center text-sm text-white/70" aria-live="polite">{message}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={done} onClick={hit} aria-label="Hit and draw a card" className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 p-3 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-40">Hit</button>
        <button type="button" disabled={done} onClick={stand} aria-label="Stand and end your turn" className="rounded-xl border border-white/15 bg-white/10 p-3 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200 disabled:opacity-40">Stand</button>
      </div>
      <p className="text-center text-xs text-white/40">Practice scoring only. No chips, deposits, or cash-out.</p>
    </div>
  );
}
