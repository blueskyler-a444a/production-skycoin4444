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
import { verifyFairRoundClient } from "@/lib/fairness";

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
  const [clientSeed, setClientSeed] = useState("sky-school-arcade");
  const [committedHash, setCommittedHash] = useState("");
  const [lastResult, setLastResult] = useState<any>(null);
  const [verifyNote, setVerifyNote] = useState("");
  const impact = trpc.ecosystemPillars.impact.useQuery(undefined, { refetchInterval: 8000 });
  const treasury = trpc.ecosystemPillars.treasury.useQuery();
  const leaderboard = trpc.ecosystemPillars.leaderboard.useQuery({}, { refetchInterval: 5000 });
  const history = trpc.ecosystemPillars.wagerHistory.useQuery(undefined, { enabled: isAuthenticated });
  const commit = trpc.ecosystemPillars.commitWagerSeed.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setCommittedHash(result.serverSeedHash);
        toast.success("Server seed hash committed.");
      }
    },
  });
  const play = trpc.ecosystemPillars.wager.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setLastResult(result);
        setCommittedHash("");
        impact.refetch();
        treasury.refetch();
        history.refetch();
      }
    },
  });
  const sandbox = treasury.data?.financialSandboxEnabled ?? false;

  const verifyRound = async (round: { serverSeed?: string | null; serverSeedHash: string; clientSeed: string; nonce: number }) => {
    if (!round.serverSeed) {
      setVerifyNote("Server seed has not been revealed yet.");
      return;
    }
    const local = await verifyFairRoundClient({
      serverSeed: round.serverSeed,
      serverSeedHash: round.serverSeedHash,
      clientSeed: round.clientSeed,
      nonce: round.nonce,
    });
    setVerifyNote(local.hashMatches ? `Verified. Hash matches. Roll ${local.roll} · dice ${local.dice} · coin ${local.coin}.` : "Hash mismatch. This round cannot be trusted.");
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-pink-300">PLAY TO IMPACT</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Gaming for Charity</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            Play milestones earn Charity Impact Points. Charity wager games use earned {SKY444T_TOKEN.symbol} test tokens only — {SKY444T_TOKEN.label}. No fiat cash-out. No real-money wagering.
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
          <p className="text-sm text-white/50">Each wager splits a platform sustainability share, a charity pool share, and a player reward pool, plus optional charity boost. Losing playable stake joins the unclaimed pool and also funds impact. Token sinks recycle SKY444T so the 1,000,000 treasury stays balanced. Commit a server seed hash, then play. Seeds are revealed after each round.</p>
          {!sandbox && <p className="text-sm text-amber-300">Wager games stay fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <select value={causeId} onChange={(e) => setCauseId(e.target.value as typeof causeId)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
              {CHARITY_CAUSES.map((cause) => <option key={cause.id} value={cause.id}>{cause.name}</option>)}
            </select>
            <Input value={wager} onChange={(e) => setWager(e.target.value)} placeholder="Wager SKY444T" />
            <Input value={boost} onChange={(e) => setBoost(e.target.value)} placeholder="Charity boost bps (0-1000)" />
            <Input value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} placeholder="Client seed" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="disabled:opacity-40" disabled={!sandbox || !isAuthenticated || commit.isPending} onClick={() => commit.mutate()}>
              Commit server seed hash
            </Button>
            {committedHash && <p className="font-mono text-xs text-cyan-200">Committed hash {committedHash}</p>}
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {WAGER_GAMES.map((game) => (
              <Button
                key={game.id}
                className="disabled:opacity-40"
                disabled={!sandbox || !isAuthenticated || play.isPending}
                onClick={() => play.mutate({ game: game.id, wager: Number(wager), causeId, charityBoostBps: Number(boost) || 0, pick: game.pick, clientSeed })}
              >
                {game.title}
              </Button>
            ))}
          </div>
          {!isAuthenticated && <p className="text-sm text-white/50"><Link href="/login" className="text-cyan-300 underline">Sign in with PGP</Link> to wager earned test tokens.</p>}
          {lastResult?.success && (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 font-mono text-xs space-y-1">
              <p>Outcome {lastResult.outcome} · {lastResult.won ? "win" : "loss"} · payout {lastResult.payout}</p>
              <p>Charity take {lastResult.split.charityTake} · playable {lastResult.split.playableStake} · impact {lastResult.charityPoints}</p>
              <p>Server seed hash {lastResult.serverSeedHash}</p>
              <p>Revealed seed {lastResult.serverSeed}</p>
              <p>Client seed {lastResult.clientSeed} · nonce {lastResult.nonce}</p>
              <Button size="sm" variant="outline" onClick={() => verifyRound(lastResult)}>Verify this round</Button>
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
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
            <h2 className="mb-3 font-semibold">Stored leaderboard</h2>
            {leaderboard.isLoading ? <p className="text-sm text-white/40">Loading stored scores…</p> : leaderboard.isError ? <p className="text-sm text-amber-200">Stored scores could not load.</p> : (leaderboard.data ?? []).length === 0 ? <p className="text-sm text-white/40">No stored scores yet.</p> : (leaderboard.data ?? []).map((row, i) => (
              <div key={i} className="flex justify-between text-sm font-mono"><span>{row.displayName} · {row.gameId}</span><span>{row.score}</span></div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 p-5">
          <h2 className="mb-3 font-semibold">Charity impact allocation by game</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {(impact.data?.byGame ?? []).map((game) => (
              <div key={game.gameId} className="rounded-xl border border-white/10 p-3">
                <div className="flex justify-between text-sm"><span>{game.title}</span><span>{game.points} pts</span></div>
                <div className="mt-2 space-y-1 text-xs text-white/50">
                  {game.causes.map((cause) => (
                    <div key={cause.causeId} className="flex justify-between"><span>{cause.name}</span><span>{cause.points}</span></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 p-5">
          <h2 className="mb-3 font-semibold">Provably fair history</h2>
          {!isAuthenticated ? (
            <p className="text-sm text-white/50">Sign in with PGP to view your roll, spin, and flip history.</p>
          ) : (history.data ?? []).length === 0 ? (
            <p className="text-sm text-white/40">No settled rounds yet. History appears after a sandbox wager.</p>
          ) : (
            <div className="space-y-3">
              {(history.data ?? []).map((round: any, index: number) => (
                <div key={`${round.nonce}-${index}`} className="rounded-xl border border-white/10 p-3 font-mono text-xs">
                  <p>{round.game} · {round.outcome} · {round.won ? "win" : "loss"} · charity {round.charityPoints}</p>
                  <p>Hash {round.serverSeedHash}</p>
                  <p>Server {round.serverSeed} · client {round.clientSeed} · nonce {round.nonce}</p>
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => verifyRound(round)}>Verify seeds</Button>
                </div>
              ))}
            </div>
          )}
          {verifyNote && <p className="mt-3 text-sm text-cyan-200">{verifyNote}</p>}
        </div>
      </div>
    </div>
  );
}
