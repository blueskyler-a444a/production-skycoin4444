import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { CHARITY_CAUSES, IMPACT_GAMES } from "@shared/ecosystem-impact";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

const WAGER_GAMES = [
  { id: "dice", title: "Charity Dice", pick: "over" },
  { id: "wheel", title: "Charity Wheel", pick: "spin" },
  { id: "coinflip", title: "Charity Coin Flip", pick: "heads" },
  { id: "raffle", title: "Charity Raffle", pick: "ticket" },
] as const;

export default function GamingForCharity() {
  const { isAuthenticated } = useAuth();
  const [causeId, setCauseId] = useState(CHARITY_CAUSES[0].id);
  const [wager, setWager] = useState("5");
  const [boost, setBoost] = useState("0");
  const [lastResult, setLastResult] = useState<any>(null);
  const impact = trpc.ecosystemPillars.impact.useQuery();
  const treasury = trpc.ecosystemPillars.treasury.useQuery();
  const leaderboard = trpc.ecosystemPillars.leaderboard.useQuery({});
  const play = trpc.ecosystemPillars.wager.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setLastResult(result);
        impact.refetch();
        treasury.refetch();
      }
    },
  });
  const sandbox = treasury.data?.financialSandboxEnabled ?? false;

  return (
    <div className="min-h-screen bg-[#09070d] text-white">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-pink-300">PLAY TO IMPACT</p>
          <h1 className="mt-2 text-4xl font-black">Gaming for Charity</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            Play milestones earn Charity Impact Points. Charity wager games use earned {SKY444T_TOKEN.symbol} test tokens only — {SKY444T_TOKEN.label}. No fiat cash-out.
          </p>
        </div>
        <Sky444tTreasuryBanner />

        <div className="grid gap-4 md:grid-cols-2">
          {IMPACT_GAMES.map((game) => (
            <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 p-5 hover:border-pink-300/40">
              <h2 className="text-lg font-semibold">{game.title}</h2>
              <p className="text-sm text-white/50">{game.summary}</p>
            </Link>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 p-5 space-y-4">
          <h2 className="text-xl font-semibold">Charity wager games</h2>
          <p className="text-sm text-white/50">Each wager splits a 2% house edge plus optional charity boost into the selected cause. Losing playable stake joins the unclaimed pool and also funds impact. Provably fair seeds are revealed after each round.</p>
          {!sandbox && <p className="text-sm text-amber-300">Wager games stay fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}
          <div className="grid gap-3 md:grid-cols-3">
            <select value={causeId} onChange={(e) => setCauseId(e.target.value as typeof causeId)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
              {CHARITY_CAUSES.map((cause) => <option key={cause.id} value={cause.id}>{cause.name}</option>)}
            </select>
            <Input value={wager} onChange={(e) => setWager(e.target.value)} placeholder="Wager SKY444T" />
            <Input value={boost} onChange={(e) => setBoost(e.target.value)} placeholder="Charity boost bps (0-1000)" />
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {WAGER_GAMES.map((game) => (
              <Button
                key={game.id}
                disabled={!sandbox || !isAuthenticated || play.isPending}
                onClick={() => play.mutate({ game: game.id, wager: Number(wager), causeId, charityBoostBps: Number(boost) || 0, pick: game.pick })}
              >
                {game.title}
              </Button>
            ))}
          </div>
          {!isAuthenticated && <p className="text-sm text-white/50"><Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to wager earned test tokens.</p>}
          {lastResult?.success && (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 font-mono text-xs">
              <p>Outcome {lastResult.outcome} · {lastResult.won ? "win" : "loss"} · payout {lastResult.payout}</p>
              <p>Charity take {lastResult.split.charityTake} · playable {lastResult.split.playableStake} · impact {lastResult.charityPoints}</p>
              <p>Server seed hash {lastResult.serverSeedHash}</p>
              <p>Revealed seed {lastResult.serverSeed}</p>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 p-5">
            <h2 className="mb-3 font-semibold">Cause progress</h2>
            {(impact.data?.byCause ?? CHARITY_CAUSES.map((c) => ({ ...c, points: 0, progress: 0 }))).map((cause: any) => (
              <div key={cause.id} className="mb-3">
                <div className="flex justify-between text-sm"><span>{cause.name}</span><span>{cause.points} pts</span></div>
                <div className="mt-1 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-pink-400" style={{ width: `${cause.progress}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 p-5">
            <h2 className="mb-3 font-semibold">Leaderboard</h2>
            {(leaderboard.data ?? []).length === 0 ? <p className="text-sm text-white/40">No scores yet.</p> : (leaderboard.data ?? []).map((row, i) => (
              <div key={i} className="flex justify-between text-sm font-mono"><span>{row.displayName}</span><span>{row.score}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
