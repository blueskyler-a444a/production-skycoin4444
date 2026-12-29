import { useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { emitRewardBurst } from "@/lib/rewardFx";

export default function SkySchoolQuiz() {
  const { isAuthenticated } = useAuth();
  const [, params] = useRoute("/sky-school/quiz/:id");
  const quizId = params?.id ?? "";
  const quiz = trpc.skySchoolAcademy.quiz.useQuery({ quizId }, { enabled: Boolean(quizId) });
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const hud = trpc.engagement.hud.useQuery(undefined, { enabled: isAuthenticated });
  const submit = trpc.skySchoolAcademy.submitQuiz.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success(result.passed ? `Mastery unlocked · +${result.xpAwarded ?? 30} XP` : "Keep studying · quiz XP recorded");
        emitRewardBurst({
          xp: result.xpAwarded ?? 30,
          sky444t: result.rewards?.reduce((sum, reward) => sum + reward.amount, 0),
          label: result.passed ? "Quiz mastery" : "Quiz recorded",
        });
        hud.refetch();
      }
    },
    onError: (error) => toast.error(error.message || "Quiz could not be graded"),
  });

  const questions = quiz.data?.questions ?? [];
  const ready = questions.length > 0 && questions.every((question) => Number.isInteger(answers[question.id]));
  const orderedAnswers = useMemo(() => questions.map((question) => answers[question.id] ?? -1), [answers, questions]);

  if (quiz.isLoading) return <div className="min-h-screen bg-[#07050f] p-8 text-white/60">Loading quiz…</div>;
  if (!quiz.data) {
    return (
      <div className="min-h-screen bg-[#07050f] p-8 text-white">
        <p>That quiz is not published.</p>
        <Link href="/sky-school" className="mt-4 inline-block text-cyan-300 underline">Back to Sky School</Link>
      </div>
    );
  }

  const result = submit.data && submit.data.success ? submit.data : null;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Link href={`/sky-school/track/${quiz.data.trackId}`} className="text-sm text-cyan-300">Back to track</Link>
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-[#00ff9d]">MASTERY QUIZ</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">{quiz.data.title}</h1>
          <p className="mt-2 text-sm text-white/55">Pass mark {quiz.data.passPercent}%. Instant feedback appears after the server grades your answers.</p>
          <p className="mt-2 font-mono text-xs text-amber-200">Quiz streak {hud.data?.quizStreak ?? 0}</p>
          <div className="mt-3">
            <div className="flex justify-between font-mono text-[10px] text-zinc-400">
              <span>Answered {Object.keys(answers).length}/{questions.length}</span>
              <span>Streak fill {Math.min(100, (hud.data?.quizStreak ?? 0) * 20)}%</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-white/10">
              <div className="quiz-progress-fill h-2 rounded-full bg-[#00ff9d]" style={{ width: `${questions.length ? Math.round((Object.keys(answers).length / questions.length) * 100) : 0}%` }} />
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-white/10">
              <div className="quiz-progress-fill h-1.5 rounded-full bg-amber-300" style={{ width: `${Math.min(100, (hud.data?.quizStreak ?? 0) * 20)}%` }} />
            </div>
          </div>
        </div>
        {questions.map((question, index) => {
          const graded = result?.results.find((item) => item.id === question.id);
          return (
            <div key={question.id} className="rounded-3xl border border-white/10 p-5">
              <p className="font-semibold">{index + 1}. {question.prompt}</p>
              <div className="mt-3 grid gap-2">
                {question.options.map((option, optionIndex) => {
                  const selected = answers[question.id] === optionIndex;
                  const showCorrect = graded && optionIndex === graded.correctIndex;
                  const showWrong = graded && selected && !graded.correct;
                  return (
                    <button
                      key={option}
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                      className={`rounded-2xl border px-4 py-3 text-left text-sm ${showCorrect ? "border-emerald-400/50 bg-emerald-400/10" : showWrong ? "border-rose-400/50 bg-rose-400/10" : selected ? "border-cyan-300/50 bg-cyan-300/10" : "border-white/10"}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {graded && <p className="mt-3 text-sm text-white/60">{graded.correct ? "Correct. " : "Not quite. "}{graded.explanation}</p>}
            </div>
          );
        })}
        {!isAuthenticated ? (
          <p className="text-sm text-white/60"><Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to submit this quiz and earn a mastery badge.</p>
        ) : (
          <Button disabled={!ready || submit.isPending || Boolean(result)} onClick={() => submit.mutate({ quizId, answers: orderedAnswers })}>
            Submit quiz
          </Button>
        )}
        {result && (
          <div className="rounded-3xl border border-white/10 p-5">
            <p className="text-2xl font-black">{result.percent}% · {result.passed ? "Mastery unlocked" : "Keep studying"}</p>
            <p className="mt-2 text-sm text-white/55">{result.correctCount} of {result.total} correct.</p>
            {result.badge && result.passed && <p className="mt-2 animate-pulse text-sm text-emerald-300">Badge popup: {result.badge.title}</p>}
            <p className="mt-2 text-sm text-cyan-200">XP popup: +{result.xpAwarded ?? 30} toward your cyber-noir rank.</p>
            {result.rewards.length > 0 && (
              <p className="mt-2 text-sm text-amber-200">
                Study rewards: {result.rewards.map((reward) => `${reward.amount} SKY444T`).join(", ")}. {result.disclaimer}
              </p>
            )}
            {result.rewardsEnabled === false && (
              <p className="mt-2 text-sm text-white/55">SKY444T quiz rewards stay gated while token features are off. XP and badges still record.</p>
            )}
            {result.certificate && (
              <Link href={`/sky-school/certificate/${result.certificate.verificationHash}`} className="mt-3 inline-block text-sm text-emerald-300 underline">
                Open shareable certificate
              </Link>
            )}
            <Link href="/gaming" className="mt-3 block text-sm text-cyan-300 underline">Practice these questions in Trivia Blitz</Link>
          </div>
        )}
      </div>
    </div>
  );
}
