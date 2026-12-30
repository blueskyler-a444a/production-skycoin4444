import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";

export default function SkySchoolAcademyTrack() {
  const [, params] = useRoute("/academy/track/:id");
  const trackId = params?.id ?? "";
  const track = trpc.skySchoolLte.track.useQuery({ trackId }, { enabled: Boolean(trackId) });
  if (track.isLoading) return <div className="p-8 text-white/60">Loading track…</div>;
  if (track.isError) return (
    <div className="p-8 text-white">
      <p role="alert" className="text-amber-200">Track could not load.</p>
      <Button variant="link" className="px-0 text-cyan-300" onClick={() => track.refetch()}>Retry</Button>
    </div>
  );
  if (!track.data) return <div className="p-8 text-white">Track not found. <Link href="/academy" className="text-cyan-300 underline">Back</Link></div>;
  return (
    <div className="cyber-shell min-h-screen px-4 py-8 pb-24 text-white md:pb-8">
      <div className="container mx-auto space-y-4">
        <Link href="/academy" className="text-sm text-cyan-300">Back to academy</Link>
        <h1 className="text-3xl font-black">{track.data.title}</h1>
        <p className="text-sm text-white/55">{track.data.summary}</p>
        {track.data.lessons.map((lesson) => (
          <Link key={lesson.id} href={`/academy/lesson/${lesson.id}`} className="block rounded-2xl border border-white/10 p-4 hover:border-cyan-300/40">
            <p className="font-mono text-xs text-cyan-200">LESSON {lesson.order}</p>
            <h2 className="text-xl font-semibold">{lesson.title}</h2>
            <p className="text-sm text-white/50">{lesson.summary}</p>
            <p className="mt-2 text-xs text-amber-200">{lesson.completed ? "Completed" : `${lesson.minutes} min micro-lesson`}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
