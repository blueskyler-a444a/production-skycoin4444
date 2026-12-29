import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { DailyQuestsPanel } from "@/components/DailyQuestsPanel";
import { CHARITY_CAUSES, IMPACT_GAMES } from "@shared/ecosystem-impact";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { WAGER_MAX_AMOUNT, WAGER_PRESET_CHIPS } from "@shared/engagement";
import { verifyFairRoundClient } from "@/lib/fairness";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { celebrate } from "@/lib/celebrationFx";
import { emitRewardBurst } from "@/lib/rewardFx";
import { GuestSandboxPanel } from "@/components/GuestSandboxPanel";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { useGuestPlay } from "@/hooks/useGuestPlay";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { GameImpactResult } from "@/components/GameImpactResult";

const WAGER_GAMES = [
  { id: "dice", title: "Charity Dice · Dice Roll", pick: "over" },
  { id: "wheel", title: "Charity Wheel · Spin/Multiplier", pick: "spin" },
  { id: "coinflip", title: "Charity Coin Flip", pick: "heads" },
  { id: "highlow", title: "High-Low", pick: "high" },
  { id: "raffle", title: "Charity Raffle", pick: "ticket" },
] as const;

export default function GamingForCharity() {
  const { isAuthenticated } = useAuth();
  const guest = useGuestPlay();
  const guestPlay = trpc.guestPlay.play.useMutation();
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const attest = trpc.tokenFeatures.attestWagerAge.useMutation();
  const attestation = trpc.tokenFeatures.wagerAttestation.useQuery(undefined, { enabled: isAuthenticated });
  useEffect(() => {
    if (attestation.data?.attested) setAgeConfirmed(true);
  }, [attestation.data?.attested]);
  const [causeId, setCauseId] = useState(CHARITY_CAUSES[0].id);
  const [wager, setWager] = useState("5");
  const [boost, setBoost] = useState("0");
  const [clientSeed, setClientSeed] = useState("sky-school-arcade");
  const [committedHash, setCommittedHash] = useState("");
  const [lastResult, setLastResult] = useState<any>(null);
  const [verifyNote, setVerifyNote] = useState("");
  const [soundOn, setSoundOn] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [boardKind, setBoardKind] = useState<"xp" | "streak" | "charity">("xp");
  const [coinPick, setCoinPick] = useState("heads");
  const [highLowPick, setHighLowPick] = useState("high");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const impact = trpc.ecosystemPillars.impact.useQuery(undefined, { refetchInterval: 8000 });
  const treasury = trpc.ecosystemPillars.treasury.useQuery();
  const leaderboard = trpc.ecosystemPillars.leaderboard.useQuery({}, { refetchInterval: 5000 });
  const engagementBoard = trpc.engagement.leaderboard.useQuery({ kind: boardKind }, { refetchInterval: 5000 });
  const hud = trpc.engagement.hud.useQuery(undefined, { refetchInterval: 8000 });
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
        setSpinning(true);
        window.setTimeout(() => setSpinning(false), 700);
        setLastResult(result);
        setCommittedHash("");
        impact.refetch();
        treasury.refetch();
        history.refetch();
        hud.refetch();
        playArcadeTone(result.won ? "win" : "lose", soundOn);
        if (result.won) {
          burstConfetti(stageRef.current);
          celebrate("arcade-win", stageRef.current);
        }
        emitRewardBurst({
          xp: 10,
          sky444t: result.won ? Math.max(0, result.payout ?? 0) : undefined,
          label: result.won ? "Charity wager win" : "Round settled",
        });
      }
    },
  });
  const sandbox = treasury.data?.financialSandboxEnabled ?? false;
  const [gameCursor, setGameCursor] = useState(0);

  useEffect(() => {
    const offBet = voiceActionBus.on("gaming:bet", ({ amount }) => setWager(String(amount)));
    const offPlay = voiceActionBus.on("gaming:play", ({ kind }) => {
      const game = kind === "spin" ? "wheel" : kind === "flip" ? "coinflip" : kind === "roll" ? "dice" : WAGER_GAMES[gameCursor].id;
      const pick = game === "coinflip" ? coinPick : game === "highlow" ? highLowPick : WAGER_GAMES.find((item) => item.id === game)?.pick ?? "over";
      play.mutate({
        game,
        wager: Number(wager),
        causeId,
        charityBoostBps: Number(boost) || 0,
        pick,
        clientSeed,
      });
    });
    const offAction = voiceActionBus.on("gaming:action", ({ action }) => {
      if (action === "switch-game") setGameCursor((i) => (i + 1) % WAGER_GAMES.length);
      if (action === "check-balance") toast.message(`Balance ${treasury.data?.userBalance ?? 0} SKY444T`);
      if (action === "cash-out") toast.message("No fiat cash-out. SKY444T stays an in-app utility credit.");
      if (action === "claim-bonus") toast.message("Daily quests on this page award streak bonuses.");
    });
    return () => {
      offBet();
      offPlay();
      offAction();
    };
  }, [boost, causeId, clientSeed, coinPick, gameCursor, highLowPick, play, treasury.data?.userBalance, wager]);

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
      <div className="container mx-auto space-y-6 px-4 py-8 pb-28">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-pink-300">PLAY TO IMPACT</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Gaming for Charity</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            Play milestones earn Charity Impact Points. Charity wager games use earned {SKY444T_TOKEN.symbol} test tokens only — {SKY444T_TOKEN.label}. Each credit is valued at $0.44 inside the platform. Every wager splits a platform sustainability fee and charity pool. No fiat cash-out. No real-money wagering.
          </p>
        </div>
        <GuestBrowseCta surface="gaming" />
        <GuestSandboxPanel />
        {!isAuthenticated && (
          <GuestPlayChrome chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        )}
        <Sky444tTreasuryBanner />
        <div className="flex flex-wrap items-center gap-3">
          <RoundUpToggle amount={Number(wager) || 5} />
          <MistakeJarQuickButton />
        </div>
        <DailyQuestsPanel />

        <div className="grid gap-4 md:grid-cols-2">
          {IMPACT_GAMES.map((game) => (
            <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 p-5 hover:border-pink-300/40">
              <h2 className="text-lg font-semibold">{game.title}</h2>
              <p className="text-sm text-white/50">{game.summary}</p>
            </Link>
          ))}
        </div>

        <div ref={stageRef} className="relative overflow-hidden rounded-2xl border border-white/10 p-5 space-y-4">
          <h2 className="text-xl font-semibold">Charity wager games</h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 font-mono text-xs text-white/60">
              <input type="checkbox" checked={soundOn} onChange={(event) => setSoundOn(event.target.checked)} />
              Retro synth SFX (muted by default)
            </label>
            <div className="min-w-[180px] flex-1">
              <p className="font-mono text-[10px] text-amber-200">Win-streak combo {hud.data?.winStreak ?? 0}</p>
              <div className="mt-1 h-2 rounded-full bg-white/10">
                <div className="combo-meter h-2 rounded-full" style={{ width: `${Math.min(100, (hud.data?.winStreak ?? 0) * 20)}%` }} />
              </div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-white/50">
              <span>Community Charity Impact Bar</span>
              <span>{impact.data?.totalPoints ?? 0} pts</span>
            </div>
            <div className="mt-1 h-3 rounded-full bg-white/10">
              <div className="h-3 rounded-full bg-pink-400" style={{ width: `${Math.min(100, Math.round(((impact.data?.totalPoints ?? 0) / 500) * 100))}%` }} />
            </div>
          </div>
          <p className="text-sm text-white/50">Each wager splits a platform sustainability share, a charity pool share, and a player reward pool, plus optional charity boost. Losing playable stake joins the unclaimed pool and also funds impact. Token sinks recycle SKY444T so the 1,000,000 treasury stays balanced. Commit a server seed hash, then play. Seeds are revealed after each round.</p>
          {!sandbox && <p className="text-sm text-amber-300">SKY444T wagers stay off until ENABLE_TOKEN_WAGERS is true. Demo chips stay available.</p>}
          {isAuthenticated && (
            <label className="flex items-center gap-2 text-xs text-white/70">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(event) => {
                  setAgeConfirmed(event.target.checked);
                  if (event.target.checked) attest.mutate({ attestedAdult: true });
                }}
              />
              I confirm I am 18+ before my first SKY444T wager. Demo chips stay ungated.
            </label>
          )}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <select value={causeId} onChange={(e) => setCauseId(e.target.value as typeof causeId)} className="rounded-md border border-white/10 bg-black/40 px-3 py-2">
              {CHARITY_CAUSES.map((cause) => <option key={cause.id} value={cause.id}>{cause.name}</option>)}
            </select>
            <Input value={wager} onChange={(e) => setWager(e.target.value)} placeholder="Wager SKY444T" />
          </div>
          <div className="flex flex-wrap gap-2" data-testid="charity-wager-controls">
            {WAGER_PRESET_CHIPS.map((chip) => (
              <button key={chip} type="button" data-hawking-target={`charity-bet-${chip}`} className="rounded-full border border-amber-300/30 px-3 py-1 font-mono text-xs text-amber-200" onClick={() => { setWager(String(chip)); playArcadeTone("click", soundOn); }}>
                {chip}
              </button>
            ))}
            <button
              type="button"
              className="rounded-full border border-amber-300/30 px-3 py-1 font-mono text-xs text-amber-200"
              onClick={() => {
                const balance = treasury.data?.userBalance ?? 0;
                setWager(String(Math.min(WAGER_MAX_AMOUNT, balance > 0 ? balance : WAGER_MAX_AMOUNT)));
              }}
            >
              MAX
            </button>
            <button type="button" className={`coin-flip rounded-full border px-3 py-1 font-mono text-xs ${spinning ? "coin-flip-active" : ""} ${coinPick === "heads" ? "border-cyan-300 text-cyan-200" : "border-white/10"}`} onClick={() => setCoinPick("heads")}>Heads</button>
            <button type="button" className={`coin-flip rounded-full border px-3 py-1 font-mono text-xs ${spinning ? "coin-flip-active" : ""} ${coinPick === "tails" ? "border-cyan-300 text-cyan-200" : "border-white/10"}`} onClick={() => setCoinPick("tails")}>Tails</button>
            <span className={`wheel-spin inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/40 font-mono text-[10px] text-amber-200 ${spinning ? "wheel-spin-active" : ""}`} aria-hidden="true">◎</span>
            <button type="button" className={`rounded-full border px-3 py-1 font-mono text-xs ${highLowPick === "high" ? "border-cyan-300 text-cyan-200" : "border-white/10"}`} onClick={() => setHighLowPick("high")}>High</button>
            <button type="button" className={`rounded-full border px-3 py-1 font-mono text-xs ${highLowPick === "low" ? "border-cyan-300 text-cyan-200" : "border-white/10"}`} onClick={() => setHighLowPick("low")}>Low</button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <Input value={boost} onChange={(e) => setBoost(e.target.value)} placeholder="Charity boost bps (0-1000)" />
            <Input value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} placeholder="Client seed" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="disabled:opacity-40 disabled:grayscale" disabled={!sandbox || !isAuthenticated || commit.isPending} onClick={() => commit.mutate()}>
              Commit server seed hash
            </Button>
            {committedHash && <p className="font-mono text-xs text-cyan-200">Committed hash {committedHash}</p>}
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            {WAGER_GAMES.map((game) => (
              <Button
                key={game.id}
                data-hawking-target={`charity-play-${game.id}`}
                className="disabled:opacity-40 disabled:grayscale"
                disabled={play.isPending || guestPlay.isPending || (isAuthenticated ? (!sandbox || !ageConfirmed) : !guest.token)}
                onClick={() => {
                  const pick = game.id === "coinflip" ? coinPick : game.id === "highlow" ? highLowPick : game.pick;
                  if (!isAuthenticated && guest.token) {
                    guestPlay.mutate({
                      token: guest.token,
                      game: `charity-${game.id}` as "charity-dice" | "charity-wheel" | "charity-coinflip" | "charity-highlow" | "charity-raffle",
                      wager: Math.min(50, Math.max(1, Number(wager) || 5)),
                      pick,
                      clientSeed,
                    }, {
                      onSuccess: (result) => {
                        if (!result.success) toast.error(result.message);
                        else {
                          setLastResult({ ...result, split: { charityTake: 0, playableStake: "wager" in result ? result.wager : 0 }, charityPoints: 0 });
                          guest.refresh();
                        }
                      },
                    });
                    return;
                  }
                  play.mutate({
                    game: game.id,
                    wager: Number(wager),
                    causeId,
                    charityBoostBps: Number(boost) || 0,
                    pick,
                    clientSeed,
                  });
                }}
              >
                {game.title}
              </Button>
            ))}
          </div>
          {!isAuthenticated && <p className="text-sm text-white/50">Guest charity rounds use demo chips with zero cash value. <Link href="/signup" className="text-cyan-300 underline">Sign up</Link> with email or PGP to keep streaks. SKY444T wagers need a one-time 18+ confirmation.</p>}
          {lastResult?.success && (
            <div className={`wager-result-burst rounded-xl border p-4 font-mono text-xs space-y-1 ${lastResult.won ? "border-emerald-400/40 bg-emerald-400/10" : "border-amber-400/30 bg-amber-400/5"}`}>
              <p className="text-sm font-semibold text-white">{lastResult.won ? "Win burst · sandbox payout recorded" : "Round settled · charity take recorded"}</p>
              <p>Outcome {lastResult.outcome} · {lastResult.won ? "win" : "loss"} · payout {lastResult.payout}</p>
              <p>Charity take {lastResult.split?.charityTake ?? 0} · playable {lastResult.split?.playableStake ?? lastResult.wager ?? 0} · impact {lastResult.charityPoints ?? 0}</p>
              <p>Server seed hash {lastResult.serverSeedHash}</p>
              <p>Revealed seed {lastResult.serverSeed}</p>
              <p>Client seed {lastResult.clientSeed} · nonce {lastResult.nonce}</p>
              <Button size="sm" variant="outline" onClick={() => verifyRound(lastResult)}>Verify this round</Button>
              <GameImpactResult won={Boolean(lastResult.won)} winRef={`${lastResult.game ?? "charity"}:${lastResult.nonce ?? lastResult.outcome}`} />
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
            <div className="mb-3 flex flex-wrap gap-2">
              {([
                ["xp", "Top XP"],
                ["streak", "Longest Streak"],
                ["charity", "Biggest Charity Contributors"],
              ] as const).map(([kind, label]) => (
                <button key={kind} type="button" onClick={() => setBoardKind(kind)} className={`rounded-full px-3 py-1 text-xs ${boardKind === kind ? "bg-amber-400/20 text-amber-200" : "border border-white/10"}`}>
                  {label}
                </button>
              ))}
            </div>
            {leaderboard.isLoading ? <p className="text-sm text-white/40">Loading stored scores…</p> : leaderboard.isError ? <p className="text-sm text-amber-200">Stored scores could not load.</p> : (engagementBoard.data ?? []).length === 0 && (leaderboard.data ?? []).length === 0 ? <p className="text-sm text-white/40">No stored scores yet.</p> : (engagementBoard.data ?? []).map((row) => (
              <div key={`${row.displayName}-${row.rank}`} className="flex justify-between text-sm font-mono"><span>{row.rank}. {row.displayName}</span><span>{row.value}</span></div>
            ))}
            <div className="mt-4 space-y-1">
              {(leaderboard.data ?? []).slice(0, 5).map((row, i) => (
                <div key={i} className="flex justify-between text-xs font-mono text-white/50"><span>{row.displayName} · {row.gameId}</span><span>{row.score}</span></div>
              ))}
            </div>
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
