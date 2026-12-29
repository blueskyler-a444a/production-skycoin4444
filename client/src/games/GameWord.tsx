import { useEffect, useMemo, useState } from "react";
import { DAILY_WORD_ALLOWED, dailyWordForDay, dailyWordScore, scoreDailyWordGuess, type WordMark } from "@shared/casual-play";
import { utcDayStamp } from "@shared/gaming-fairness";
import { haptic, playTone } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

export default function GameWord({ muted, onHud, onFinish }: CasualGameHandle) {
  const answer = useMemo(() => dailyWordForDay(utcDayStamp()), []);
  const [guesses, setGuesses] = useState<Array<{ word: string; marks: WordMark[] }>>([]);
  const [current, setCurrent] = useState("");
  const [done, setDone] = useState(false);
  const started = useMemo(() => Date.now(), []);

  const submit = (word: string) => {
    if (done || word.length !== 5) return;
    if (!DAILY_WORD_ALLOWED.has(word) && word !== answer) return;
    const marks = scoreDailyWordGuess(answer, word);
    const next = [...guesses, { word, marks }];
    setGuesses(next);
    setCurrent("");
    const won = word === answer;
    const score = dailyWordScore(won, next.length, Date.now() - started);
    onHud({ score, combo: won ? next.length : 0, moves: next.length });
    playTone(won ? "win" : "tap", muted);
    haptic(won ? [12, 30, 12] : 8);
    if (won || next.length >= 6) {
      setDone(true);
      onFinish({ score, combo: won ? 7 - next.length : 0, moves: next.length });
    }
  };

  const type = (letter: string) => {
    if (done) return;
    if (letter === "enter") submit(current);
    else if (letter === "back") setCurrent((value) => value.slice(0, -1));
    else if (current.length < 5) setCurrent((value) => value + letter);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter") type("enter");
      else if (event.key === "Backspace") type("back");
      else if (/^[a-zA-Z]$/.test(event.key)) type(event.key.toLowerCase());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, done, guesses]);

  return (
    <div className="mx-auto w-full max-w-[390px]" data-testid="game-word">
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, row) => {
          const guess = guesses[row];
          const letters = (guess?.word ?? (row === guesses.length ? current : "")).padEnd(5, " ").split("");
          return (
            <div key={row} className="grid grid-cols-5 gap-2">
              {letters.map((letter, col) => {
                const mark = guess?.marks[col];
                const tone = mark === "correct" ? "bg-emerald-500 text-black" : mark === "present" ? "bg-amber-400 text-black" : mark === "absent" ? "bg-white/10 text-white/50" : "border border-white/15 bg-black/30";
                return (
                  <div key={col} className={`flex h-12 items-center justify-center rounded-lg text-lg font-black uppercase ${tone}`}>
                    {letter.trim()}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="mt-4 space-y-2">
        {KEYS.map((row) => (
          <div key={row} className="flex justify-center gap-1">
            {row.split("").map((letter) => (
              <button key={letter} type="button" className="h-10 min-w-7 rounded-md bg-white/10 px-2 text-xs font-bold uppercase" onClick={() => type(letter)}>
                {letter}
              </button>
            ))}
          </div>
        ))}
        <div className="flex justify-center gap-2">
          <button type="button" className="rounded-md bg-white/10 px-3 py-2 text-xs font-bold" onClick={() => type("back")}>Delete</button>
          <button type="button" className="rounded-md bg-cyan-400/20 px-3 py-2 text-xs font-bold text-cyan-100" onClick={() => type("enter")}>Enter</button>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-white/45">Today&apos;s shared five-letter puzzle. Six guesses.</p>
    </div>
  );
}
