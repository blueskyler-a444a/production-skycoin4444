import { useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function SkySchoolLesson() {
  const { isAuthenticated } = useAuth();
  const [, params] = useRoute("/sky-school/lesson/:id");
  const lessonId = params?.id ?? "";
  const lesson = trpc.skySchoolAcademy.lesson.useQuery({ lessonId }, { enabled: Boolean(lessonId) });
  const complete = trpc.skySchoolAcademy.completeLesson.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.alreadyCompleted ? "Lesson already completed." : `Lesson complete · +${result.xpAwarded ?? 20} XP`);
        lesson.refetch();
      }
    },
  });
  const tutor = trpc.skySchoolAcademy.tutor.useMutation({
    onSuccess: (result) => {
      setReply(result.reply);
      setFallback(result.fallback);
    },
    onError: (error) => toast.error(error.message || "Tutor is unavailable"),
  });
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("");
  const [fallback, setFallback] = useState(false);

  if (lesson.isLoading) return <div className="min-h-screen bg-[#07050f] p-8 text-white/60">Loading lesson…</div>;
  if (!lesson.data) {
    return (
      <div className="min-h-screen bg-[#07050f] p-8 text-white">
        <p>That lesson is not published.</p>
        <Link href="/sky-school" className="mt-4 inline-block text-cyan-300 underline">Back to Sky School</Link>
      </div>
    );
  }

  const data = lesson.data;
  return (
    <div className="min-h-screen bg-[#07050f] text-white">
      <div className="container mx-auto grid gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Link href={`/sky-school/track/${data.trackId}`} className="text-sm text-cyan-300">Back to {data.track?.title ?? "track"}</Link>
          <div>
            <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">LESSON {data.order}</p>
            <h1 className="mt-2 text-4xl font-black">{data.title}</h1>
            <p className="mt-2 text-sm text-white/55">{data.summary}</p>
          </div>
          <div className="space-y-4 text-sm leading-7 text-white/80">
            {data.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <h2 className="font-semibold">Key points</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/70">
              {data.keyPoints.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">
            Practice: {data.practice}
          </div>
          <div className="flex flex-wrap gap-3">
            {data.previousLessonId && <Link href={`/sky-school/lesson/${data.previousLessonId}`} className="rounded-full border border-white/10 px-4 py-2 text-sm">Previous</Link>}
            {data.nextLessonId && (
              <Link href={`/sky-school/lesson/${data.nextLessonId}`} className="rounded-full bg-cyan-400/20 px-4 py-2 text-sm text-cyan-100">
                Next Lesson →
              </Link>
            )}
            {data.quizId && <Link href={`/sky-school/quiz/${data.quizId}`} className="rounded-full border border-white/10 px-4 py-2 text-sm">Track quiz</Link>}
            {isAuthenticated ? (
              <Button onClick={() => complete.mutate({ lessonId: data.id })} disabled={complete.isPending || data.completed}>
                {data.completed ? "Completed" : "Mark complete"}
              </Button>
            ) : (
              <Link href="/login" className="rounded-full bg-cyan-400/15 px-4 py-2 text-sm text-cyan-200">Sign in with PGP to save progress</Link>
            )}
          </div>
        </div>
        <aside className="h-fit rounded-3xl border border-white/10 p-4">
          <h2 className="font-semibold">HOPE AI Study Tutor</h2>
          <p className="mt-1 text-xs text-white/45">Grounded in this lesson. Offline fallback appears when no LLM key is configured.</p>
          {!isAuthenticated ? (
            <p className="mt-4 text-sm text-white/60"><Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to ask the tutor.</p>
          ) : (
            <div className="mt-4 space-y-3">
              <Input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about this lesson" />
              <Button className="w-full" disabled={!draft.trim() || tutor.isPending} onClick={() => tutor.mutate({ lessonId: data.id, message: draft })}>
                Ask HOPE AI
              </Button>
              {reply && (
                <div className="rounded-2xl border border-white/10 bg-black/30 p-3 text-sm text-white/75">
                  {fallback && <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">Offline fallback</p>}
                  {reply}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
