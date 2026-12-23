import { useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
    <div className="min-h-screen bg-[#07050f] text-white">
      <div className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Link href={`/sky-school/track/${quiz.data.trackId}`} className="text-sm text-cyan-300">Back to track</Link>
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-violet-300">MASTERY QUIZ</p>
          <h1 className="mt-2 text-4xl font-black">{quiz.data.title}</h1>
          <p className="mt-2 text-sm text-white/55">Pass mark {quiz.data.passPercent}%. Instant feedback appears after the server grades your answers.</p>
          <p className="mt-2 font-mono text-xs text-amber-200">Quiz streak {hud.data?.quizStreak ?? 0}</p>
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
          </div>
        )}
      </div>
    </div>
  );
}
