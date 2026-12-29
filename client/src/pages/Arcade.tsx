import { Link } from "wouter";
import { GUEST_ARCADE_CATALOG } from "@shared/guest-play";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";
import { Spade, Flame, Circle, Dices, Coins, Star, CircleDot } from "lucide-react";

const ICONS: Record<string, typeof Spade> = {
  blackjack: Spade,
  crash: Flame,
  plinko: Circle,
  dice: Dices,
  coinflip: Coins,
  slots: Star,
  roulette: CircleDot,
  "daily-wheel": CircleDot,
};

export default function Arcade() {
  const guest = useGuestPlay();
  const featured = GUEST_ARCADE_CATALOG[0]!;
  const rest = GUEST_ARCADE_CATALOG.slice(1);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-6xl space-y-5 px-4 py-8 pb-28">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">GUEST ARCADE · NO SIGN-IN</p>
          <h1 className="mt-2 text-3xl font-black sm:text-5xl">Blackjack first. Then the rest of the floor.</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">Open any table immediately with demo chips. Wagering disabled for real value. Token rewards, cash-out, and real-money wagering stay disabled.</p>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening guest arcade…</p> : null}
        {guest.start.isError ? <p className="text-sm text-amber-200">Guest arcade could not start. Refresh to retry.</p> : null}
        <Link href={featured.href} className="block overflow-hidden rounded-[28px] border border-emerald-300/30 bg-[linear-gradient(135deg,rgba(16,185,129,0.22),rgba(0,0,0,0.4))] p-5 sm:p-7" data-testid="featured-blackjack">
          <p className="font-mono text-[10px] tracking-[0.24em] text-emerald-200">FEATURED TABLE</p>
          <h2 className="mt-2 text-3xl font-black">Blackjack</h2>
          <p className="mt-2 max-w-xl text-sm text-white/70">{featured.blurb} Pays 3:2. Deal, hit, stand, double, or split.</p>
          <span className="mt-4 inline-flex h-12 items-center rounded-xl bg-amber-300 px-5 font-black text-black">Sit at the table</span>
        </Link>
        <GuestPlayChrome compact chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {rest.map((game) => {
            const Icon = ICONS[game.id] ?? Star;
            return (
              <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-amber-300/40">
                <Icon className="mb-2 h-5 w-5 text-amber-200" />
                <h3 className="font-semibold">{game.title}</h3>
                <p className="mt-1 text-xs text-white/45">{game.blurb}</p>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/gaming-for-charity" className="rounded-full bg-pink-400/15 px-4 py-2 text-sm text-pink-100">Charity wagers</Link>
          <Link href="/gaming" className="rounded-full border border-white/10 px-4 py-2 text-sm">Gaming hub</Link>
          <Link href="/leaderboards" className="rounded-full border border-white/10 px-4 py-2 text-sm">Leaderboards</Link>
          <Link href="/fair" className="rounded-full border border-white/10 px-4 py-2 text-sm">Verify fairness</Link>
        </div>
        <GuestPlayChrome chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
      </div>
    </div>
  );
}
