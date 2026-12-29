import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { DailyQuestsPanel } from "@/components/DailyQuestsPanel";
import { DailyWheelCard } from "@/components/DailyWheelModal";
import { StreakChestTrack } from "@/components/StreakChestTrack";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { CharityBossGoalCard } from "@/components/CharityBossGoalCard";
import { IMPACT_GAMES } from "@shared/ecosystem-impact";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { GuestSandboxPanel } from "@/components/GuestSandboxPanel";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { CharityWagerVoicePanel } from "@/components/CharityWagerVoicePanel";
import { CharityArcade } from "@/components/CharityArcade";
import { ViralShareCard } from "@/components/ViralShareCard";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { RoundUpToggle } from "@/components/RoundUpToggle";

export default function GamingHub() {
  const [gameId, setGameId] = useState<string | undefined>(undefined);
  const [boardKind, setBoardKind] = useState<"xp" | "streak" | "charity">("xp");
  const leaderboard = trpc.ecosystemPillars.leaderboard.useQuery({ gameId }, { refetchInterval: 5000 });
  const engagementBoard = trpc.engagement.leaderboard.useQuery({ kind: boardKind }, { refetchInterval: 5000 });
  const hub = trpc.ecosystemPillars.gamingHub.useQuery(undefined, { refetchInterval: 8000 });
  const impact = trpc.ecosystemPillars.impact.useQuery(undefined, { refetchInterval: 8000 });

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-full space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-amber-300">ARCADE / CYBER-NOIR</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl md:text-5xl">Playable arcade, stored scores, daily streaks</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            Casual games award Charity Impact Points and $0-value SKY444T test tokens. Token payouts and real-money wagering stay disabled.
          </p>
          <p className="mt-2 max-w-2xl text-xs text-amber-200/80">{SKY444T_TOKEN.disclaimer} No fiat cash-out.</p>
        </div>
        <Link href="/game/blackjack" className="block rounded-[28px] border border-emerald-300/30 bg-[linear-gradient(135deg,rgba(16,185,129,0.2),transparent)] p-5" data-testid="gaming-featured-blackjack">
          <p className="font-mono text-[10px] tracking-[0.24em] text-emerald-200">FEATURED · NO SIGN-IN</p>
          <h2 className="mt-1 text-2xl font-black">Blackjack pays 3:2</h2>
          <p className="mt-1 text-sm text-white/60">Sit at the felt table immediately with demo chips. Hit, stand, double, split, then deal again.</p>
        </Link>
        <GuestBrowseCta surface="gaming" />
        <section className="rounded-2xl border border-cyan-400/20 p-4" data-testid="gaming-quick-play">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Quick Play</h2>
            <Link href="/play" className="text-xs text-cyan-300 underline">Open all cabinets</Link>
          </div>
          <p className="mt-1 text-xs text-white/50">Casual skill games with daily seeds. Guests can play without signing in.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/play/2048" className="rounded-full border border-white/10 px-3 py-1 text-xs">2048</Link>
            <Link href="/play/snake" className="rounded-full border border-white/10 px-3 py-1 text-xs">Neon Snake</Link>
            <Link href="/play/flap" className="rounded-full border border-white/10 px-3 py-1 text-xs">Tap Flyer</Link>
            <Link href="/play/word" className="rounded-full border border-white/10 px-3 py-1 text-xs">Daily Word</Link>
          </div>
        </section>
        <GuestSandboxPanel />
        <Sky444tTreasuryBanner compact />
        <CharityWagerVoicePanel />
        <CharityArcade />
        <ViralShareCard kind="charity" headline={`My games & tips have raised ${impact.data?.totalPoints ?? 0} SKY444T for charity`} charityTotal={impact.data?.totalPoints ?? 0} />
        <div className="flex flex-wrap items-center gap-3">
          <RoundUpToggle amount={5} />
          <MistakeJarQuickButton />
        </div>
        <DailyQuestsPanel />
        <div className="grid gap-4 lg:grid-cols-2">
          <DailyWheelCard />
          <CharityBossGoalCard />
        </div>
        <StreakVaultCard />
        <StreakChestTrack />
        <div className="rounded-2xl border border-white/10 p-4">
          <div className="flex justify-between text-xs text-white/50">
            <span>Community Charity Impact Bar</span>
            <span>{impact.data?.totalPoints ?? 0} pts</span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-white/10">
            <div className="h-3 rounded-full bg-pink-400" style={{ width: `${Math.min(100, Math.round(((impact.data?.totalPoints ?? 0) / 500) * 100))}%` }} />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4">
            <p className="text-xs text-white/40">Current streak</p>
            <p className="mt-1 text-3xl font-black text-amber-300">{hub.data?.streak.currentStreak ?? 0} days</p>
            <p className="text-xs text-white/40">Best {hub.data?.streak.bestStreak ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 p-4 md:col-span-2">
            <h2 className="font-semibold">Daily challenges</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              {(hub.data?.challenges ?? []).map((challenge) => (
                <div key={challenge.id} className={`rounded-xl border p-3 ${challenge.completed ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10"}`}>
                  <p className="text-sm font-medium">{challenge.title}</p>
                  <p className="mt-1 text-xs text-white/45">{challenge.summary}</p>
                  <p className="mt-2 font-mono text-xs text-amber-200">{challenge.progress}/{challenge.target}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {IMPACT_GAMES.map((game) => (
            <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(251,191,36,0.08),transparent)] p-5 transition hover:-translate-y-0.5 hover:border-amber-300/40">
              <h2 className="text-xl font-semibold">{game.title}</h2>
              <p className="mt-2 text-sm text-white/50">{game.summary}</p>
              <p className="mt-3 font-mono text-xs text-amber-200">Milestone {game.milestone}</p>
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/gaming-for-charity" className="rounded-full bg-amber-400/15 px-4 py-2 text-sm text-amber-200">Open play-to-impact hub</Link>
          <Link href="/casino" className="rounded-full border border-white/10 px-4 py-2 text-sm">Open casino lobby</Link>
          <Link href="/arcade" className="rounded-full border border-white/10 px-4 py-2 text-sm">Open guest arcade</Link>
          <Link href="/game/blackjack" className="rounded-full bg-emerald-400/15 px-4 py-2 text-sm text-emerald-100">Play Blackjack</Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Stored leaderboard</h2>
              <div className="flex flex-wrap gap-2">
                {([
                  ["xp", "Top XP"],
                  ["streak", "Longest Streak"],
                  ["charity", "Biggest Charity Contributors"],
                ] as const).map(([kind, label]) => (
                  <button key={kind} onClick={() => setBoardKind(kind)} className={`rounded-full px-3 py-1 text-xs ${boardKind === kind ? "bg-pink-400/20 text-pink-200" : "border border-white/10"}`}>
                    {label}
                  </button>
                ))}
                <button onClick={() => setGameId(undefined)} className={`rounded-full px-3 py-1 text-xs ${!gameId ? "bg-amber-400/20 text-amber-200" : "border border-white/10"}`}>All</button>
                {IMPACT_GAMES.map((game) => (
                  <button key={game.id} onClick={() => setGameId(game.id)} className={`rounded-full px-3 py-1 text-xs ${gameId === game.id ? "bg-amber-400/20 text-amber-200" : "border border-white/10"}`}>
                    {game.title}
                  </button>
                ))}
              </div>
            </div>
            {leaderboard.isLoading ? <p className="text-sm text-white/40">Loading stored scores…</p> : leaderboard.isError ? <p className="text-sm text-amber-200">Stored scores could not load. Retry shortly.</p> : (engagementBoard.data ?? []).length === 0 && (leaderboard.data ?? []).length === 0 ? <p className="text-sm text-white/40">No scores recorded yet. Finish a game to add a stored score.</p> : (
              <div className="space-y-2 text-sm">
                {(engagementBoard.data ?? []).map((row) => (
                  <div key={`${row.displayName}-${row.rank}`} className="flex justify-between font-mono">
                    <span>{row.rank}. {row.displayName}</span>
                    <span>{row.value}</span>
                  </div>
                ))}
                {(leaderboard.data ?? []).map((row, i) => (
                  <div key={`${row.gameId}-${i}`} className="flex justify-between font-mono text-white/50">
                    <span>{i + 1}. {row.displayName} · {row.gameId}</span>
                    <span>{row.score}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 p-5">
            <h2 className="mb-3 font-semibold">Charity impact by game</h2>
            {(impact.data?.byGame ?? []).map((game) => (
              <div key={game.gameId} className="mb-3 rounded-xl border border-white/10 p-3">
                <div className="flex justify-between text-sm">
                  <span>{game.title}</span>
                  <span className="font-mono text-amber-200">{game.points} pts</span>
                </div>
                <p className="mt-1 text-xs text-white/40">{game.plays} plays · best {game.bestScore}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
