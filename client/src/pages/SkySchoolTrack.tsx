import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";

export default function SkySchoolTrack() {
  const [, params] = useRoute("/sky-school/track/:id");
  const trackId = params?.id ?? "";
  const track = trpc.skySchoolAcademy.track.useQuery({ trackId }, { enabled: Boolean(trackId) });

  if (track.isLoading) return <div className="min-h-screen bg-[#07050f] p-8 text-white/60">Loading track…</div>;
  if (!track.data) {
    return (
      <div className="min-h-screen bg-[#07050f] p-8 text-white">
        <p>That track is not in the Sky School catalog.</p>
        <Link href="/sky-school" className="mt-4 inline-block text-cyan-300 underline">Back to Sky School</Link>
      </div>
    );
  }

  const data = track.data;
  return (
    <div className="min-h-screen bg-[#07050f] text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <Link href="/sky-school" className="text-sm text-cyan-300">Back to Sky School</Link>
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">{data.glyph} TRACK</p>
          <h1 className="mt-2 text-4xl font-black">{data.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">{data.summary}</p>
          {data.relatedHref && (
            <Link href={data.relatedHref} className="mt-3 inline-flex text-sm text-amber-200 underline">
              {data.relatedLabel ?? "Open related area"}
            </Link>
          )}
        </div>
        <div className="h-2 rounded-full bg-white/10">
          <div className="h-2 rounded-full bg-cyan-400" style={{ width: `${data.progress}%` }} />
        </div>
        <div className="space-y-3">
          {data.lessons.map((lesson) => (
            <Link key={lesson.id} href={`/sky-school/lesson/${lesson.id}`} className="block rounded-2xl border border-white/10 p-4 hover:border-cyan-300/40">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{lesson.order}. {lesson.title}</p>
                  <p className="mt-1 text-sm text-white/50">{lesson.summary}</p>
                </div>
                <span className="font-mono text-xs text-white/40">{lesson.completed ? "Done" : `${lesson.minutes} min`}</span>
              </div>
            </Link>
          ))}
        </div>
        {data.quizId && (
          <Link href={`/sky-school/quiz/${data.quizId}`} className="inline-flex rounded-full bg-cyan-400/15 px-4 py-2 text-sm text-cyan-200">
            Take mastery quiz
          </Link>
        )}
      </div>
    </div>
  );
}
