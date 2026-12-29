import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export function HomeVoteCards() {
  const hub = trpc.communityVote.hub.useQuery(undefined, { refetchInterval: 12000 });
  const cards = hub.data?.cards ?? [];
  return (
    <section className="mx-auto mb-6 w-full max-w-5xl text-left" data-testid="home-vote-cards">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-200/80">SkyPulse · community polls</p>
        <Link href="/vote" className="text-xs text-cyan-300 underline">Open voting hub</Link>
      </div>
      {cards.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-black/30 p-3 text-xs text-slate-400">
          No new poll cards yet. Non-binding community voting lives at /vote.
        </p>
      ) : (
        <div className="grid gap-2">
          {cards.slice(0, 3).map((card) => (
            <Link key={card.id} href={card.href} className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-200">SkyPulse card</p>
              <p className="mt-1 text-sm font-semibold text-white">{card.title}</p>
              <p className="mt-1 text-xs text-slate-400">{card.body}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
