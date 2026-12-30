import { useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ViralShareCard } from "@/components/ViralShareCard";

export default function SkySchoolAcademyLesson() {
  const { isAuthenticated } = useAuth();
  const [, params] = useRoute("/academy/lesson/:id");
  const lessonId = params?.id ?? "";
  const lesson = trpc.skySchoolLte.lesson.useQuery({ lessonId }, { enabled: Boolean(lessonId) });
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [drawer, setDrawer] = useState(false);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("");
  const submit = trpc.skySchoolLte.submitLesson.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.alreadyCompleted ? "Already completed." : result.passed ? `Passed · +${result.sky444t} SKY444T` : "Keep going — a heart was spent.");
        lesson.refetch();
      }
    },
  });
  const tutor = trpc.skySchoolLte.tutor.useMutation({
    onSuccess: (result) => setReply(result.reply),
  });

  if (lesson.isLoading) return <div className="p-8 text-white/60">Loading lesson…</div>;
  if (lesson.isError) return (
    <div className="p-8 text-white">
      <p role="alert" className="text-amber-200">Lesson could not load.</p>
      <Button variant="link" className="px-0 text-cyan-300" onClick={() => lesson.refetch()}>Retry</Button>
    </div>
  );
  if (!lesson.data) return <div className="p-8 text-white">Lesson not found.</div>;
  const data = lesson.data;
  const ordered = data.quiz.map((_, index) => answers[index] ?? -1);

  return (
    <div className="cyber-shell min-h-screen px-4 py-8 pb-24 text-white md:pb-8">
      <div className="container mx-auto grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <Link href={`/academy/track/${data.trackId}`} className="text-sm text-cyan-300">Back to track</Link>
          <h1 className="text-3xl font-black">{data.title}</h1>
          <div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-cyan-400" style={{ width: data.completed ? "100%" : "40%" }} /></div>
          {data.body.map((paragraph) => <p key={paragraph} className="text-sm leading-7 text-white/80">{paragraph}</p>)}
          <div className="space-y-3">
            {data.quiz.map((question, index) => (
              <div key={question.prompt} className="rounded-2xl border border-white/10 p-4">
                <p className="font-medium">{question.prompt}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {question.options.map((option, optionIndex) => (
                    <button key={option} type="button" data-hawking-target={`lte-${index}-${optionIndex}`} onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))} className={`rounded-full px-3 py-1 text-xs ${answers[index] === optionIndex ? "bg-cyan-400/20" : "border border-white/10"}`}>
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {isAuthenticated ? (
            <Button data-hawking-target="lte-submit" disabled={ordered.some((value) => value < 0) || submit.isPending} onClick={() => submit.mutate({ lessonId: data.id, answers: ordered })}>
              Submit micro-quiz
            </Button>
          ) : (
            <Link href="/login" className="text-cyan-300 underline">Sign in with PGP to earn SKY444T</Link>
          )}
          {submit.isError && (
            <p role="alert" className="rounded-xl border border-amber-400/30 p-3 text-sm text-amber-200">
              The quiz could not be submitted. Your answers are unchanged; try again.
            </p>
          )}
          {submit.data?.success && (
            <div role="status" className={`rounded-2xl border p-4 ${submit.data.passed ? "border-emerald-400/30 bg-emerald-400/5" : "border-rose-400/30 bg-rose-400/5"}`}>
              <p className="font-semibold">{submit.data.alreadyCompleted ? "This lesson is already complete" : submit.data.passed ? "Lesson complete" : "Try this lesson again"}</p>
              <p className="mt-1 text-sm text-white/60">
                {submit.data.alreadyCompleted
                  ? `Score: ${submit.data.passed ? "passed" : "saved"} · no duplicate reward`
                  : `${submit.data.percent}% score · ${submit.data.hearts} hearts · ${submit.data.streak} day streak${submit.data.sky444t ? ` · ${submit.data.sky444t} SKY444T` : ""}`}
              </p>
            </div>
          )}
          {submit.data?.success && submit.data.certificate && (
            <ViralShareCard kind="certificate" headline={`Certified in ${data.track?.title ?? "Sky School"} on Sky School — earn SKY444T while learning`} trackTitle={data.track?.title} />
          )}
          {data.completed && data.nextLessonId && <Link href={`/academy/lesson/${data.nextLessonId}`} className="block text-cyan-300">Next lesson →</Link>}
        </div>
        <aside className="h-fit rounded-3xl border border-white/10 p-4">
          <Button className="w-full" variant="outline" onClick={() => setDrawer((open) => !open)}>Ask HOPE AI Tutor</Button>
          {drawer && (
            <div className="mt-3 space-y-2">
              <Input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about this lesson" />
              <Button className="w-full" disabled={!draft.trim() || !isAuthenticated} onClick={() => tutor.mutate({ lessonId: data.id, message: draft })}>Ask</Button>
              {reply && <p className="text-sm text-white/70">{reply}</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
