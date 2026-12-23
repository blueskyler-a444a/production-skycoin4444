import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { IMPACT_GAMES } from "@shared/ecosystem-impact";

export default function GamingHub() {
  const leaderboard = trpc.ecosystemPillars.leaderboard.useQuery({});
  return (
    <div className="min-h-screen bg-[#09070d] text-white">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-amber-300">GAMING FOR CHARITY</p>
          <h1 className="mt-2 text-4xl font-black">Playable arcade, impact points, SKY444T rewards</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">Casual games award Charity Impact Points and $0-value SKY444T test tokens. Token payouts and real-money wagering stay disabled.</p>
        </div>
        <Sky444tTreasuryBanner compact />
        <div className="grid gap-4 md:grid-cols-2">
          {IMPACT_GAMES.map((game) => (
            <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 p-5 hover:border-amber-300/40">
              <h2 className="text-xl font-semibold">{game.title}</h2>
              <p className="mt-2 text-sm text-white/50">{game.summary}</p>
              <p className="mt-3 font-mono text-xs text-amber-200">Milestone {game.milestone}</p>
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/gaming-for-charity" className="rounded-full bg-amber-400/15 px-4 py-2 text-sm text-amber-200">Open play-to-impact hub</Link>
          <Link href="/arcade" className="rounded-full border border-white/10 px-4 py-2 text-sm">Arcade previews</Link>
        </div>
        <div className="rounded-2xl border border-white/10 p-5">
          <h2 className="mb-3 font-semibold">Leaderboard</h2>
          {(leaderboard.data ?? []).length === 0 ? <p className="text-sm text-white/40">No scores recorded yet.</p> : (
            <div className="space-y-2 text-sm">
              {(leaderboard.data ?? []).map((row, i) => (
                <div key={`${row.gameId}-${i}`} className="flex justify-between font-mono">
                  <span>{i + 1}. {row.displayName} · {row.gameId}</span>
                  <span>{row.score}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
