import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { GUEST_PLAY_DISCLAIMER, GUEST_PLAY_MAX_WAGER, GUEST_PLAY_RESPONSIBLE, guestNeedsChipRefill } from "@shared/guest-play";
import { readMutePreference, writeMutePreference } from "@/lib/guestPlay";

export function GuestPlayChrome({
  chips,
  handle,
  streak,
  token,
  onLimitsSaved,
  compact = false,
}: {
  chips: number;
  handle: string;
  streak: number;
  token: string | null;
  onLimitsSaved?: () => void;
  compact?: boolean;
}) {
  const { isAuthenticated } = useAuth();
  const ticker = trpc.guestPlay.ticker.useQuery(undefined, { refetchInterval: 6000 });
  const jackpot = trpc.guestPlay.jackpot.useQuery(undefined, { refetchInterval: 8000 });
  const board = trpc.guestPlay.leaderboard.useQuery(undefined, { refetchInterval: 10000 });
  const setLimits = trpc.guestPlay.setLimits.useMutation({ onSuccess: () => onLimitsSaved?.() });
  const refill = trpc.guestPlay.refillChips.useMutation({ onSuccess: () => onLimitsSaved?.() });
  const session = trpc.guestPlay.state.useQuery(
    { token: token ?? "pending-guest-play-token-xx" },
    { enabled: Boolean(token), refetchOnWindowFocus: false },
  );
  const [muted, setMuted] = useState(readMutePreference);
  const [dailyCap, setDailyCap] = useState(250);
  const [sessionMinutes, setSessionMinutes] = useState(30);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const liveChips = session.data && "chips" in session.data ? session.data.chips : chips;
  const dailyWagered = session.data && "dailyWagered" in session.data ? session.data.dailyWagered : 0;
  const sessionExpired = Boolean(session.data && "sessionExpired" in session.data && session.data.sessionExpired);
  const dailyCapReached = Boolean(session.data && "dailyCapReached" in session.data && session.data.dailyCapReached);
  const showNudge = !nudgeDismissed && (sessionExpired || dailyCapReached || dailyWagered >= dailyCap);
  const broke = guestNeedsChipRefill(liveChips);

  return (
    <div className="space-y-3" data-testid="guest-play-chrome">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/20 bg-black/30 px-3 py-2 sm:px-4 sm:py-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200">Guest demo chips · $0 cash value</p>
          <p className="text-lg font-black text-white">{chips} chips · {handle}</p>
          <p className="hidden text-xs text-white/50 sm:block">Streak {streak} · never converts to SKY444T</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              writeMutePreference(next);
            }}
          >
            {muted ? "Unmute" : "Mute"}
          </button>
          <Link href="/fair" className="rounded-full border border-cyan-300/30 px-3 py-1.5 text-xs text-cyan-100">Verify fairness</Link>
          {broke ? (
            <button
              type="button"
              data-testid="guest-refill-chips"
              className="rounded-full bg-cyan-300 px-3 py-1.5 text-xs font-black text-black disabled:opacity-40"
              disabled={!token || refill.isPending}
              onClick={() => token && refill.mutate({ token })}
            >
              Refill 1,000 chips
            </button>
          ) : null}
        </div>
      </div>

      {showNudge ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3 py-2" data-testid="guest-play-nudge">
          <p className="text-xs text-amber-50">
            {sessionExpired
              ? "You have been at the tables for a while. This reminder never blocks the next hand."
              : "You passed your optional daily demo-chip reminder. Play can continue."}
          </p>
          <button type="button" className="rounded-full border border-white/15 px-3 py-1 text-xs" onClick={() => setNudgeDismissed(true)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {compact ? null : (
      <>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 px-3 py-2" data-testid="guest-win-ticker">
        {ticker.isLoading ? <p className="text-xs text-white/40">Loading recent wins…</p> : ticker.isError ? <p className="text-xs text-amber-200">Ticker could not load.</p> : (ticker.data ?? []).length === 0 ? <p className="text-xs text-white/40">No guest wins yet. Deal a hand to light the ticker.</p> : (
          <div className="flex gap-6 overflow-x-auto text-xs text-amber-100">
            {(ticker.data ?? []).map((row) => (
              <span key={`${row.handle}-${row.headline}`} className="whitespace-nowrap">{row.headline}</span>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-pink-300/20 p-4">
          <p className="text-xs text-white/45">Progressive charity demo pot</p>
          <p className="mt-1 text-3xl font-black text-pink-200">{jackpot.data?.meter ?? 444}</p>
          <div className="mt-2 h-2 rounded-full bg-white/10">
            <div className="h-2 rounded-full bg-pink-400" style={{ width: `${Math.min(100, ((jackpot.data?.meter ?? 444) % 1000) / 10)}%` }} />
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 p-4">
          <p className="mb-2 text-sm font-semibold">Guest leaderboard</p>
          {board.isLoading ? <p className="text-xs text-white/40">Loading ranks…</p> : board.isError ? <p className="text-xs text-amber-200">Leaderboard could not load.</p> : (board.data ?? []).length === 0 ? <p className="text-xs text-white/40">No guest scores yet.</p> : (board.data ?? []).slice(0, 5).map((row) => (
            <div key={row.handle} className="flex justify-between font-mono text-xs text-white/70">
              <span>{row.rank}. {row.handle}</span>
              <span>streak {row.bestStreak}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 p-4">
        <p className="text-sm font-semibold">Responsible play</p>
        <p className="mt-1 text-xs leading-5 text-white/50">{GUEST_PLAY_RESPONSIBLE}</p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs text-white/60">Daily reminder
            <input type="number" min={20} max={500} value={dailyCap} onChange={(event) => setDailyCap(Number(event.target.value) || 250)} className="mt-1 block h-10 w-24 rounded-md border border-white/10 bg-black/40 px-2" />
          </label>
          <label className="text-xs text-white/60">Session reminder
            <input type="number" min={5} max={120} value={sessionMinutes} onChange={(event) => setSessionMinutes(Number(event.target.value) || 30)} className="mt-1 block h-10 w-24 rounded-md border border-white/10 bg-black/40 px-2" />
          </label>
          <button
            type="button"
            className="h-10 rounded-full bg-white/10 px-4 text-xs"
            disabled={!token || setLimits.isPending}
            onClick={() => token && setLimits.mutate({ token, dailyCap, sessionMinutes })}
          >
            Save reminders
          </button>
        </div>
        {broke ? (
          <button
            type="button"
            data-testid="guest-refill-chips-panel"
            className="mt-3 h-11 rounded-full bg-cyan-300 px-4 text-sm font-black text-black disabled:opacity-40"
            disabled={!token || refill.isPending}
            onClick={() => token && refill.mutate({ token })}
          >
            Refill 1,000 chips
          </button>
        ) : (
          <p className="mt-2 text-[11px] text-white/40">Need a fresh stack? Refill unlocks below {GUEST_PLAY_MAX_WAGER} demo chips.</p>
        )}
        <p className="mt-2 text-[11px] leading-5 text-white/40">{GUEST_PLAY_DISCLAIMER}</p>
        {!isAuthenticated && <p className="mt-2 text-xs text-cyan-200">Play now. Sign in with PGP later to keep streaks and achievements.</p>}
      </div>
      </>
      )}
    </div>
  );
}

export function GuestSignInPrompt({ show, onClose }: { show: boolean; onClose: () => void }) {
  const { isAuthenticated } = useAuth();
  if (!show || isAuthenticated) return null;
  return (
    <div className="rounded-2xl border border-cyan-300/30 bg-cyan-400/10 p-4" data-testid="guest-signin-prompt">
      <p className="text-sm text-cyan-50">Sign in with PGP to keep your winnings and streak.</p>
      <p className="mt-1 text-xs text-white/50">Demo chips stay worthless. Only streaks and achievements can migrate.</p>
      <div className="mt-3 flex gap-2">
        <Link href="/login" className="rounded-full bg-cyan-400/20 px-3 py-1.5 text-sm text-cyan-100">Sign in with PGP</Link>
        <button type="button" className="rounded-full border border-white/10 px-3 py-1.5 text-sm" onClick={onClose}>Keep playing</button>
      </div>
    </div>
  );
}
