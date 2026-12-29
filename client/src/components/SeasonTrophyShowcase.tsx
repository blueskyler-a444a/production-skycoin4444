import { Trophy } from "lucide-react";
import { trpc } from "@/lib/trpc";

export function SeasonTrophyShowcase({ userId }: { userId: number }) {
  const trophies = trpc.sprint86.profileTrophies.useQuery({ userId });
  const rows = trophies.data?.trophies ?? [];
  return (
    <section className="mb-6 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4" data-testid="trophy-showcase">
      <div className="mb-3 flex items-center gap-2">
        <Trophy className="h-4 w-4 text-amber-300" />
        <h3 className="text-sm font-bold text-white">Season trophy showcase</h3>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-white/45">No weekly trophies yet. Climb Top Tipper, Top Gamer, Top Learner, or Top Charity Hero.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {rows.map((trophy) => (
            <div key={`${trophy.weekStamp}-${trophy.trophyId}`} className="rounded-xl border border-amber-300/30 bg-black/30 px-3 py-2">
              <p className="text-xs font-semibold text-amber-100">{trophy.label}</p>
              <p className="font-mono text-[10px] text-white/45">Week {trophy.weekStamp} · {trophy.score}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
