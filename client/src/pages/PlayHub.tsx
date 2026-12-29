import { useEffect, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CASUAL_GAMES, CASUAL_PLAY_DISCLAIMER } from "@shared/casual-play";
import { readCasualGuestToken, writeCasualGuestToken } from "@/lib/casualGuest";
import { Gamepad2, Flame, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PlayHub() {
  const catalog = trpc.casualPlay.catalog.useQuery();
  const games = catalog.data?.games ?? CASUAL_GAMES;
  const { isAuthenticated } = useAuth();
  const [guestToken, setGuestToken] = useState<string | null>(() => readCasualGuestToken());
  const startGuest = trpc.casualPlay.startGuest.useMutation();
  const refill = trpc.casualPlay.refillDemoChips.useMutation();
  const profile = trpc.casualPlay.profile.useQuery({ guestToken: guestToken ?? undefined });

  useEffect(() => {
    if (isAuthenticated || guestToken) return;
    void startGuest.mutateAsync().then((session) => {
      writeCasualGuestToken(session.token);
      setGuestToken(session.token);
    });
  }, [guestToken, isAuthenticated, startGuest]);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">QUICK PLAY</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Addictive skill games. One more run.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
            Guests can play every cabinet. Daily seeds match for everyone. Sign in after a high score to keep it on your account.
          </p>
          <p className="mt-2 max-w-2xl text-xs text-amber-200/80">{catalog.data?.disclaimer ?? CASUAL_PLAY_DISCLAIMER}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4">
            <Flame className="h-4 w-4 text-amber-300" />
            <p className="mt-2 text-sm font-semibold">Streak {profile.data?.streak ?? 0} days</p>
            <p className="mt-1 text-xs text-white/50">Play today to keep the streak and collect bonus demo chips.</p>
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <p className="text-sm font-semibold">Demo chips {profile.data?.demoChips ?? 80}</p>
            <p className="mt-1 text-xs text-white/50">$0 cash value. Guests can refill for free anytime.</p>
            <Button
              type="button"
              size="sm"
              className="mt-3"
              data-testid="hub-refill"
              onClick={() => {
                void refill.mutateAsync({ guestToken: isAuthenticated ? undefined : guestToken ?? undefined }).then(() => profile.refetch());
              }}
            >
              Free chip refill
            </Button>
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <Trophy className="h-4 w-4 text-cyan-300" />
            <p className="mt-2 text-sm font-semibold">Badges {(profile.data?.achievements ?? []).length}</p>
            <p className="mt-1 text-xs text-white/50">
              {(profile.data?.achievements ?? []).slice(0, 3).map((item) => item.title).join(" · ") || "Finish a run to earn the first badge."}
            </p>
          </div>
        </div>

        <section data-testid="quick-play-section" className="rounded-3xl border border-cyan-400/20 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.12),_transparent_46%)] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Gamepad2 className="h-5 w-5 text-cyan-300" /> Quick Play</h2>
            <p className="font-mono text-xs text-white/45">Today {catalog.data?.dayStamp ?? "UTC"} · daily challenge on</p>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {games.map((game) => (
              <Link
                key={game.id}
                href={game.href}
                data-testid={`quick-play-${game.id}`}
                className="rounded-2xl border border-white/10 bg-black/40 p-4 transition hover:-translate-y-0.5 hover:border-cyan-300/40"
              >
                <p className="text-sm font-bold">{game.title}</p>
                <p className="mt-2 text-xs leading-5 text-white/50">{game.blurb}</p>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-amber-200">Daily seed on</p>
              </Link>
            ))}
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4">
            <Flame className="h-4 w-4 text-amber-300" />
            <p className="mt-2 text-sm font-semibold">Streaks and combos</p>
            <p className="mt-1 text-xs text-white/50">Come back tomorrow to keep the Quick Play streak alive.</p>
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <Trophy className="h-4 w-4 text-cyan-300" />
            <p className="mt-2 text-sm font-semibold">Guest leaderboards</p>
            <p className="mt-1 text-xs text-white/50">Each cabinet keeps daily, weekly, and all-time boards without sign-in.</p>
          </div>
          <Link href="/gaming" className="rounded-2xl border border-white/10 p-4 hover:border-amber-300/40">
            <p className="text-sm font-semibold">Daily wheel and streaks</p>
            <p className="mt-1 text-xs text-white/50">The charity gaming hub still hosts the daily wheel and streak chests.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
