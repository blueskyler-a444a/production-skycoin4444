import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { ViralShareCard } from "@/components/ViralShareCard";

export default function SkySchoolAcademy() {
  const { isAuthenticated } = useAuth();
  const catalog = trpc.skySchoolLte.catalog.useQuery();
  const certs = trpc.skySchoolLte.certificates.useQuery(undefined, { enabled: isAuthenticated });

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden text-white" data-testid="sky-school-academy">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <p className="font-mono text-xs tracking-[0.28em] text-cyan-300">SKY SCHOOL ACADEMY</p>
        <h1 className="text-3xl font-black sm:text-5xl">Learn-to-earn, four bite-sized tracks</h1>
        <p className="max-w-2xl text-sm text-white/60">
          Duolingo-style streaks, hearts, and instant SKY444T study rewards. {SKY444T_TOKEN.disclaimer}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Streak flame</p><p className="text-3xl font-black text-amber-300">{catalog.data?.streak ?? 0} days</p></div>
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Hearts</p><p className="text-3xl font-black text-rose-300">{catalog.data?.hearts ?? 5}</p></div>
          <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs text-white/40">Academy XP</p><p className="text-3xl font-black text-cyan-200">{catalog.data?.xp ?? 0}</p></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {(catalog.data?.tracks ?? []).map((track) => (
            <Link key={track.id} href={`/academy/track/${track.id}`} className="rounded-3xl border border-white/10 p-5 hover:border-cyan-300/40">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[10px] text-cyan-200">{track.glyph}</span>
                <span className="font-mono text-xs text-white/40">{track.progress}%</span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold">{track.title}</h2>
              <p className="mt-2 text-sm text-white/55">{track.summary}</p>
              <div className="mt-4 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-cyan-400" style={{ width: `${track.progress}%` }} /></div>
              <p className="mt-2 text-xs text-amber-200">{track.rewardSky444t} SKY444T on track completion · $0 cash value</p>
            </Link>
          ))}
        </div>
        {(certs.data ?? []).map((cert) => (
          <div key={cert.verificationHash} className="space-y-3 rounded-2xl border border-emerald-400/30 p-4">
            <p className="font-semibold">{cert.track?.title} · {cert.badgeTier}</p>
            <p className="break-all font-mono text-xs text-white/50">{cert.verificationHash}</p>
            <ViralShareCard kind="certificate" headline={`Certified in ${cert.track?.title ?? "Sky School"} on Sky School — earn SKY444T while learning`} trackTitle={cert.track?.title} />
          </div>
        ))}
        <Link href="/sky-school" className="inline-block text-sm text-cyan-300 underline">Open the original five-track Sky School catalog</Link>
      </div>
    </div>
  );
}
