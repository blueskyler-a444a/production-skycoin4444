import { useMemo, useState } from "react";
import { pickDailyTrivia, triviaRunScore } from "@shared/casual-play";
import { utcDayStamp } from "@shared/gaming-fairness";
import { haptic, playTone } from "@/lib/playFx";
import type { CasualGameHandle } from "./types";

export default function GameTrivia({ muted, onHud, onFinish }: CasualGameHandle) {
  const questions = useMemo(() => pickDailyTrivia(utcDayStamp(), 8), []);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const question = questions[index];

  const choose = (choice: number) => {
    if (!question || locked) return;
    setLocked(true);
    const hit = choice === question.correctIndex;
    const nextCorrect = correct + (hit ? 1 : 0);
    const nextCombo = hit ? combo + 1 : 0;
    const nextMax = Math.max(maxCombo, nextCombo);
    setCorrect(nextCorrect);
    setCombo(nextCombo);
    setMaxCombo(nextMax);
    playTone(hit ? "score" : "fail", muted);
    haptic(hit ? 10 : [8, 20, 8]);
    const moves = index + 1;
    const score = triviaRunScore(nextCorrect, questions.length, nextMax);
    onHud({ score, combo: nextCombo, moves });
    window.setTimeout(() => {
      if (index + 1 >= questions.length) {
        onFinish({ score, combo: nextMax, moves });
      } else {
        setIndex(index + 1);
        setLocked(false);
      }
    }, 450);
  };

  if (!question) return null;
  return (
    <div className="mx-auto w-full max-w-[390px]" data-testid="game-trivia">
      <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">{question.topic} · {index + 1}/{questions.length}</p>
      <h2 className="mt-2 text-lg font-bold">{question.prompt}</h2>
      <div className="mt-4 space-y-2">
        {question.options.map((option, choice) => (
          <button
            key={option}
            type="button"
            disabled={locked}
            onClick={() => choose(choice)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-left text-sm hover:border-cyan-300/40"
          >
            {option}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/45">Daily Sky School quiz. Crypto and DevOps, no wagering.</p>
    </div>
  );
}
