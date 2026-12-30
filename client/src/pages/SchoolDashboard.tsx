import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";

export default function SchoolDashboard() {
  const { isAuthenticated } = useAuth();
  const catalog = trpc.skySchoolLte.catalog.useQuery();
  const certs = trpc.skySchoolLte.certificates.useQuery(undefined, { enabled: isAuthenticated });
  const tracks = catalog.data?.tracks ?? [];
  const resume = tracks.find((track) => track.progress > 0 && track.progress < 100)
    ?? tracks.find((track) => track.nextLessonId);

  return (
    <div className="cyber-shell min-h-screen px-4 py-8 pb-24 text-white md:pb-8">
      <div className="container mx-auto space-y-6">
        <p className="font-mono text-xs tracking-[0.28em] text-cyan-300">SKY SCHOOL</p>
        <h1 className="text-3xl font-black">Learning dashboard</h1>
        {!isAuthenticated && (
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm text-white/70">
            Browse the academy now. <Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to save progress.
          </div>
        )}
        {catalog.isLoading && <div role="status" className="h-32 animate-pulse rounded-3xl bg-white/5" />}
        {catalog.isError && (
          <div role="alert" className="rounded-2xl border border-amber-400/30 p-4 text-sm text-amber-200">
            Progress could not load.
            <Button variant="link" className="ml-2 px-0 text-amber-200" onClick={() => catalog.refetch()}>Retry</Button>
          </div>
        )}
        {resume?.nextLessonId && (
          <div className="rounded-3xl border border-cyan-400/30 bg-cyan-400/5 p-5">
            <p className="font-mono text-[10px] tracking-[0.22em] text-cyan-200">CONTINUE</p>
            <h2 className="mt-2 text-xl font-semibold">{resume.nextLessonTitle}</h2>
            <p className="mt-1 text-sm text-white/55">{resume.title} · {resume.progress}% complete</p>
            <Link href={`/academy/lesson/${resume.nextLessonId}`} className="mt-4 inline-flex rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-black">Continue lesson</Link>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Streak</p><p className="mt-1 text-2xl font-bold text-amber-300">{catalog.data?.streak ?? 0} days</p></div>
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Hearts</p><p className="mt-1 text-2xl font-bold text-rose-300">{catalog.data?.hearts ?? 5}</p></div>
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">XP</p><p className="mt-1 text-2xl font-bold text-cyan-200">{catalog.data?.xp ?? 0}</p></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {tracks.map((track) => (
            <Link key={track.id} href={`/academy/track/${track.id}`} className="rounded-3xl border border-white/10 p-5 hover:border-cyan-300/40">
              <div className="flex justify-between"><span className="font-mono text-xs text-cyan-200">{track.glyph}</span><span className="text-xs text-white/40">{track.progress}%</span></div>
              <h2 className="mt-3 text-xl font-semibold">{track.title}</h2>
              <div className="mt-4 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-cyan-400" style={{ width: `${track.progress}%` }} /></div>
            </Link>
          ))}
        </div>
        {isAuthenticated && certs.isLoading && <p role="status" className="text-sm text-white/50">Loading certificates…</p>}
        {isAuthenticated && certs.isError && <p role="alert" className="text-sm text-amber-200">Certificates could not load.</p>}
        {isAuthenticated && (certs.data?.length ?? 0) > 0 && (
          <div className="rounded-3xl border border-emerald-400/30 p-5">
            <h2 className="font-semibold">Certificates</h2>
            <div className="mt-3 space-y-2">{certs.data?.map((cert) => <p key={cert.verificationHash} className="text-sm text-white/70">{cert.track?.title} · {cert.badgeTier}</p>)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
