import { useMemo, useRef, useState } from "react";
import type { CasualGameHandle } from "./types";

const BASE = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
const BLANKS = [1, 3, 4, 6, 9, 11, 12, 14];

function puzzleFor(seed: number) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const symbols = [1, 2, 3, 4];
  for (let i = symbols.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [symbols[i], symbols[j]] = [symbols[j]!, symbols[i]!];
  }
  const solution = BASE.map((value) => symbols[value - 1]!);
  const board = solution.map((value, index) => BLANKS.includes(index) ? 0 : value);
  return { solution, board };
}

export default function GameSudoku({ seed, onHud, onFinish }: CasualGameHandle) {
  const puzzle = useMemo(() => puzzleFor(seed), [seed]);
  const [board, setBoard] = useState(puzzle.board);
  const [selected, setSelected] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("Fill each row, column, and 2×2 box with 1–4.");
  const started = useRef(Date.now());
  const finished = useRef(false);

  const choose = (value: number) => {
    if (selected == null || board[selected] !== 0 || finished.current) return;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    if (puzzle.solution[selected] !== value) {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setMessage(nextMistakes >= 3 ? "Three mistakes — puzzle complete." : `Not quite. ${3 - nextMistakes} tries left.`);
      const score = Math.max(0, (8 - nextMistakes) * 70);
      onHud({ score, combo: 0, moves: nextMoves });
      if (nextMistakes >= 3 && !finished.current) {
        finished.current = true;
        onFinish({ score, combo: 0, moves: nextMoves });
      }
      return;
    }
    const next = [...board];
    next[selected] = value;
    setBoard(next);
    setSelected(null);
    const solved = next.every((cell, index) => cell === puzzle.solution[index]);
    const score = next.filter((cell, index) => BLANKS.includes(index) && cell !== 0).length * 100;
    setMessage(solved ? "Puzzle solved!" : "Correct. Keep going.");
    onHud({ score, combo: solved ? 8 : 0, moves: nextMoves });
    if (solved && !finished.current) {
      finished.current = true;
      onFinish({ score: Math.min(1000, score + Math.max(0, 200 - Math.floor((Date.now() - started.current) / 1000))), combo: 8, moves: nextMoves });
    }
  };

  return (
    <div className="mx-auto w-full max-w-[390px]" data-testid="game-sudoku">
      <div className="mb-3 flex justify-between text-xs text-white/55">
        <span>Mini Sudoku · 4×4</span><span>Mistakes {mistakes}/3</span>
      </div>
      <div className="mx-auto grid max-w-[320px] grid-cols-4 overflow-hidden rounded-xl border-2 border-cyan-300/40">
        {board.map((value, index) => {
          const given = !BLANKS.includes(index);
          const selectedCell = selected === index;
          const thickRight = index % 4 === 1;
          const thickBottom = Math.floor(index / 4) === 1;
          return (
            <button
              key={index}
              type="button"
              disabled={given || finished.current}
              onClick={() => setSelected(index)}
              className={`aspect-square border border-white/10 text-xl font-bold ${thickRight ? "border-r-2 border-r-cyan-300/40" : ""} ${thickBottom ? "border-b-2 border-b-cyan-300/40" : ""} ${selectedCell ? "bg-cyan-400/25 text-cyan-100" : given ? "bg-white/10 text-white" : "bg-black/30 text-cyan-200"}`}
            >
              {value || ""}
            </button>
          );
        })}
      </div>
      <div className="mx-auto mt-3 grid max-w-[320px] grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((value) => (
          <button key={value} type="button" onClick={() => choose(value)} disabled={selected == null || finished.current} className="rounded-lg border border-white/10 bg-white/10 py-3 text-lg font-bold hover:bg-cyan-400/15">{value}</button>
        ))}
      </div>
      <p className="mt-3 min-h-10 text-center text-xs text-white/55" aria-live="polite">{message}</p>
    </div>
  );
}
