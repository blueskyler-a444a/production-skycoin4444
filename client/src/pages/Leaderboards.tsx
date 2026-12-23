import { useState } from "react";
import { Link } from "wouter";
import { Crown, Heart, Mic2, Sparkles, Trophy } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { LEADERBOARD_TABS, type LeaderboardTabId } from "@shared/habit-loops";
import { ProfileFrameBadges } from "@/components/ProfileFrameBadges";

const TAB_ICONS = {
  donors: Heart,
  tippers: Sparkles,
  gamers: Trophy,
  hosts: Mic2,
} as const;

export default function Leaderboards() {
  const { user } = useAuth();
  const [tab, setTab] = useState<LeaderboardTabId>("donors");
  const board = trpc.leaderboards.weekly.useQuery({ tab }, { refetchInterval: 8000 });
  const mine = trpc.leaderboards.me.useQuery({ tab }, { enabled: Boolean(user) });

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-amber-300">WEEKLY SEASON · RESETS MONDAY UTC</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Leaderboards & leagues</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">
            Bronze → Silver → Gold → Diamond → 4444 Legend. Rankings reset every UTC week from stored charity, tips, wagers, and board hosting. Earnings unpublished.
          </p>
          <p className="mt-2 text-xs text-zinc-400">Top Charity Donors · Biggest Spoils & Tippers · Top Charity Gamers · Top Lounge & Board Hosts</p>
          <p className="mt-2 text-xs text-zinc-500">Week {board.data?.weekStamp ?? "—"} · resets {board.data?.resetsAt ? new Date(board.data.resetsAt).toUTCString() : "Monday 00:00 UTC"}</p>
        </div>

        <div className="flex max-w-full gap-2 overflow-x-auto pb-1" data-testid="leaderboard-tabs">
          {LEADERBOARD_TABS.map((item) => {
            const Icon = TAB_ICONS[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${tab === item.id ? "bg-amber-300/20 text-amber-100" : "border border-white/10 text-zinc-300"}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {mine.data?.me ? (
          <div className="rounded-2xl border border-[#00ff9d]/25 bg-[#00ff9d]/5 p-4">
            <p className="text-xs text-zinc-400">Your standing</p>
            <p className="mt-1 font-semibold">#{mine.data.me.rank} · {mine.data.me.leagueLabel} · {mine.data.me.score} {LEADERBOARD_TABS.find((item) => item.id === tab)?.unit}</p>
            <div className="mt-2"><ProfileFrameBadges userId={user!.id} /></div>
          </div>
        ) : null}

        <div className="space-y-2">
          {(board.data?.entries ?? []).length === 0 ? (
            <p className="rounded-2xl border border-white/10 p-6 text-sm text-zinc-400">No stored weekly scores yet. Contribute, tip, play, or host a board thread to enter a league.</p>
          ) : board.data?.entries.map((entry) => (
            <div key={`${entry.userId}-${entry.rank}`} className="flex items-center gap-3 rounded-2xl border border-white/10 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 font-mono text-sm">
                {entry.rank <= 3 ? <Crown className="h-4 w-4 text-amber-300" /> : entry.rank}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/profile/${entry.userId}`} className="block truncate font-semibold hover:underline">{entry.user.displayName}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-300">{entry.leagueLabel}</span>
                  <ProfileFrameBadges userId={entry.userId} compact />
                </div>
              </div>
              <div className="text-right font-mono text-sm text-amber-200">{entry.score}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
