import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export function KarmaBadge({ userId, compact = false }: { userId?: number; compact?: boolean }) {
  const profile = trpc.charity.getKarmaProfile.useQuery(userId ? { userId } : undefined, { refetchInterval: 12_000 });
  const data = profile.data;
  const rankLabel = data?.rank?.label ?? "Turning It Around";
  const progress = data?.progress ?? 0;
  const karma = data?.karmaScore ?? 0;

  if (compact) {
    return (
      <Link href="/charity" className="karma-badge-chip" data-testid="karma-badge-compact">
        <span className="karma-pulse" />
        {rankLabel} · {karma} karma
      </Link>
    );
  }

  return (
    <section className="karma-card overflow-hidden rounded-2xl border border-rose-400/25 bg-[linear-gradient(180deg,rgba(244,63,94,0.12),transparent)] p-4 sm:p-5" data-testid="karma-badge">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.22em] text-rose-300">GOOD KARMA / REDEMPTION RANK</p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">{rankLabel}</h2>
          <p className="mt-1 font-mono text-sm text-amber-200">{karma} Good Karma</p>
        </div>
        <div className="rounded-full border border-rose-300/30 px-3 py-1 font-mono text-[11px] text-rose-100">
          {data?.nextRank ? `${data.remaining} to ${data.nextRank.label}` : "Max rank"}
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className="karma-progress h-2.5 rounded-full" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          { label: "Modeled meals", value: data?.impact.mealsFunded ?? 0 },
          { label: "Mentorship hours", value: data?.impact.youthMentorshipHours ?? 0 },
          { label: "Clean water days", value: data?.impact.cleanWaterDays ?? 0 },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/10 bg-black/20 p-3">
            <p className="font-mono text-lg font-black text-emerald-300">{stat.value}</p>
            <p className="text-[11px] text-zinc-400">{stat.label}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-5 text-zinc-500">{data?.disclaimer}</p>
    </section>
  );
}
