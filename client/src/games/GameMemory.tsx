import { useMemo, useRef, useState } from "react";
import type { CasualGameHandle } from "./types";

const SYMBOLS = ["🚀", "💎", "🌙", "⚡", "🪐", "🦊"];

type Card = { id: number; pair: number; matched: boolean };

function makeDeck(seed: number): Card[] {
  let state = seed >>> 0;
  const random = () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const deck = SYMBOLS.flatMap((_, pair) => [
    { id: pair * 2, pair, matched: false },
    { id: pair * 2 + 1, pair, matched: false },
  ]);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

export default function GameMemory({ seed, onHud, onFinish }: CasualGameHandle) {
  const deck = useMemo(() => makeDeck(seed), [seed]);
  const [matched, setMatched] = useState<number[]>([]);
  const [shown, setShown] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const finished = useRef(false);
  const started = useRef(Date.now());

  const flip = (index: number) => {
    if (locked || shown.includes(index) || matched.includes(deck[index]!.pair) || finished.current) return;
    if (shown.length === 0) {
      setShown([index]);
      return;
    }
    const first = shown[0]!;
    const nextMoves = moves + 1;
    const hit = deck[first]!.pair === deck[index]!.pair;
    const nextMatched = hit ? [...matched, deck[index]!.pair] : matched;
    const nextCombo = hit ? combo + 1 : 0;
    const nextScore = nextMatched.length * 100 + (nextMatched.length === SYMBOLS.length ? Math.max(0, 300 - Math.floor((Date.now() - started.current) / 1000) * 5) : 0);
    setMoves(nextMoves);
    setCombo(nextCombo);
    setShown([first, index]);
    if (hit) setMatched(nextMatched);
    onHud({ score: nextScore, combo: nextCombo, moves: nextMoves });
    if (nextMatched.length === SYMBOLS.length) {
      finished.current = true;
      onFinish({ score: nextScore, combo: nextCombo, moves: nextMoves });
      return;
    }
    setLocked(true);
    window.setTimeout(() => {
      setShown([]);
      setLocked(false);
    }, hit ? 450 : 850);
  };

  return (
    <div className="mx-auto w-full max-w-[390px]" data-testid="game-memory">
      <div className="mb-3 flex justify-between text-xs text-white/55">
        <span>Pairs {matched.length}/{SYMBOLS.length}</span>
        <span>Moves {moves}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {deck.map((card, index) => {
          const visible = shown.includes(index) || matched.includes(card.pair);
          return (
            <button
              key={card.id}
              type="button"
              aria-label={visible ? SYMBOLS[card.pair] : "Reveal card"}
              aria-pressed={visible}
              disabled={locked || matched.includes(card.pair) || shown.includes(index)}
              onClick={() => flip(index)}
              className={`flex aspect-square items-center justify-center rounded-xl border text-2xl transition ${visible ? "border-cyan-300/50 bg-cyan-400/15" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
            >
              {visible ? SYMBOLS[card.pair] : "✦"}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-xs text-white/45">Find all six pairs. The daily seed gives everyone the same shuffle.</p>
    </div>
  );
}
