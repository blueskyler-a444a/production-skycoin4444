import { Link } from "wouter";
import { CASINO_LOBBY_CATALOG } from "@shared/guest-casino";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";
import { trpc } from "@/lib/trpc";
import { Spade, Flame, Circle, Dices, Coins, Star, CircleDot, Club } from "lucide-react";

const ICONS: Record<string, typeof Spade> = {
  blackjack: Spade,
  "video-poker": Club,
  crash: Flame,
  plinko: Circle,
  dice: Dices,
  coinflip: Coins,
  slots: Star,
  roulette: CircleDot,
  "daily-wheel": CircleDot,
};

export default function CasinoLobby() {
  const guest = useGuestPlay();
  const lobby = trpc.guestPlay.lobby.useQuery(undefined, { refetchInterval: 7000 });
  const tournamentQuery = trpc.guestPlay.tournament.useQuery({ token: guest.token ?? undefined }, { enabled: Boolean(guest.token), refetchInterval: 8000 });
  const tournament = { data: tournamentQuery.data ?? lobby.data?.tournament };
  const join = trpc.guestPlay.joinTournament.useMutation({ onSuccess: () => { guest.refresh(); void tournamentQuery.refetch(); void lobby.refetch(); } });
  const featured = CASINO_LOBBY_CATALOG[0]!;
  const roulette = CASINO_LOBBY_CATALOG[1]!;
  const originals = CASINO_LOBBY_CATALOG.filter((game) => ["crash", "plinko", "dice", "coinflip", "mines", "limbo", "hilo", "keno", "towers", "wheel", "diamonds"].includes(game.id));
  const rest = CASINO_LOBBY_CATALOG.filter((game) => game.id !== featured.id && game.id !== roulette.id && !originals.some((item) => item.id === game.id));

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-6xl space-y-5 px-4 py-8 pb-40">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">CASINO LOBBY · GUEST DEMO CHIPS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-5xl">Blackjack first. Then the casino floor.</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">Open any table immediately with demo chips. Wagering disabled for real value. Token rewards, cash-out, and real-money wagering stay disabled.</p>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening casino lobby…</p> : null}
        {guest.start.isError ? <p className="text-sm text-amber-200">Casino lobby could not start. Refresh to retry.</p> : null}

        <Link href="/crypto" className="block overflow-hidden rounded-[28px] border border-cyan-300/30 bg-[linear-gradient(135deg,rgba(34,211,238,0.18),rgba(0,0,0,0.4))] p-5" data-testid="lobby-trade-room">
          <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-200">SKY TRADING CENTER</p>
          <h2 className="mt-2 text-2xl font-black">Crypto hub and paper Trade Room</h2>
          <p className="mt-2 max-w-xl text-sm text-white/70">Open the Crypto hub, then the paper desk with Sky Trader. Education and fun only — not financial advice.</p>
          <span className="mt-4 inline-flex h-12 items-center rounded-xl bg-cyan-200 px-5 font-black text-black">Open trading center</span>
        </Link>

        <Link href={featured.href} className="block overflow-hidden rounded-[28px] border border-emerald-300/30 bg-[linear-gradient(135deg,rgba(16,185,129,0.22),rgba(0,0,0,0.4))] p-5 sm:p-7" data-testid="featured-blackjack">
          <p className="font-mono text-[10px] tracking-[0.24em] text-emerald-200">FEATURED TABLE</p>
          <h2 className="mt-2 text-3xl font-black">Blackjack</h2>
          <p className="mt-2 max-w-xl text-sm text-white/70">{featured.blurb} Pays 3:2. Deal, hit, stand, double, or split.</p>
          <span className="mt-4 inline-flex h-12 items-center rounded-xl bg-amber-300 px-5 font-black text-black">Sit at the table</span>
        </Link>

        <Link href={roulette.href} className="block overflow-hidden rounded-[28px] border border-rose-300/30 bg-[linear-gradient(135deg,rgba(190,18,60,0.22),rgba(0,0,0,0.4))] p-5" data-testid="featured-roulette">
          <p className="font-mono text-[10px] tracking-[0.24em] text-rose-200">EUROPEAN ROULETTE</p>
          <h2 className="mt-2 text-2xl font-black">Roulette</h2>
          <p className="mt-2 max-w-xl text-sm text-white/70">{roulette.blurb} Hot and cold numbers, spin history, and a full chip board.</p>
          <span className="mt-4 inline-flex h-12 items-center rounded-xl bg-amber-300 px-5 font-black text-black">Open the wheel</span>
        </Link>

        <GuestPlayChrome chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4" data-testid="lobby-recent-wins">
            <p className="text-sm font-semibold">Live recent wins</p>
            {lobby.isLoading ? <p className="mt-2 text-xs text-white/40">Loading wins…</p> : (lobby.data?.ticker ?? []).length === 0 ? <p className="mt-2 text-xs text-white/40">No guest wins yet.</p> : (lobby.data?.ticker ?? []).slice(0, 6).map((row) => (
              <p key={`${row.handle}-${row.headline}`} className="mt-1 text-xs text-amber-100">{row.headline}</p>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 p-4" data-testid="lobby-hot-games">
            <p className="text-sm font-semibold">Hot games</p>
            {(lobby.data?.hotGames ?? []).length === 0 ? <p className="mt-2 text-xs text-white/40">Blackjack is heating up first.</p> : (lobby.data?.hotGames ?? []).map((row) => (
              <p key={row.game} className="mt-1 flex justify-between text-xs text-white/70"><span>{row.game}</span><span>{row.plays} plays</span></p>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 p-4" data-testid="lobby-leaderboard">
            <p className="text-sm font-semibold">Guest leaderboard</p>
            {(lobby.data?.leaderboard ?? []).slice(0, 6).map((row) => (
              <p key={row.handle} className="mt-1 flex justify-between font-mono text-xs text-white/70"><span>{row.rank}. {row.handle}</span><span>streak {row.bestStreak}</span></p>
            ))}
          </div>
        </div>

        <section className="rounded-[28px] border border-amber-300/20 bg-black/30 p-4 sm:p-5" data-testid="guest-tournament">
          <p className="font-mono text-[10px] tracking-[0.24em] text-amber-200">DAILY GUEST TOURNAMENT</p>
          <h2 className="mt-1 text-2xl font-black">Buy in with {tournament.data?.buyIn ?? 20} demo chips</h2>
          <p className="mt-1 text-sm text-white/55">Timed UTC leaderboard. Top three earn Daily Gold, Silver, or Bronze badges. Demo chips have zero cash value.</p>
          <p className="mt-1 text-xs text-white/40">Ends {tournament.data?.endsAt ?? "at UTC midnight"}.</p>
          <button
            type="button"
            data-testid="join-tournament"
            disabled={!guest.token || join.isPending || tournament.data?.mine?.day === tournament.data?.day}
            onClick={() => guest.token && join.mutate({ token: guest.token })}
            className="mt-3 h-12 rounded-xl bg-amber-300 px-5 font-black text-black disabled:opacity-40"
          >
            {tournament.data?.mine?.day === tournament.data?.day ? "Joined today's tournament" : "Join tournament"}
          </button>
          {join.data && !join.data.success ? <p className="mt-2 text-sm text-amber-200">{join.data.message}</p> : null}
          <div className="mt-4 space-y-1">
            {(tournament.data?.board ?? []).length === 0 ? <p className="text-xs text-white/40">No tournament scores yet.</p> : (tournament.data?.board ?? []).map((row) => (
              <p key={row.handle} className="flex justify-between text-xs text-white/70"><span>{row.rank}. {row.handle}{row.badge ? ` · ${row.badge}` : ""}</span><span>{row.score}</span></p>
            ))}
          </div>
        </section>

        <section data-testid="crypto-originals-row">
          <h2 className="text-xl font-black">Crypto Originals</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {originals.map((game) => (
              <Link key={game.id} href={game.href} className="group rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-amber-300/40 hover:bg-white/10" data-testid={`lobby-tile-${game.id}`}>
                {(() => {
                  const Icon = ICONS[game.id] ?? Star;
                  return <div className="mb-3 flex h-16 items-center justify-center rounded-xl border border-amber-200/10 bg-gradient-to-br from-amber-300/10 to-cyan-300/5"><Icon className="h-9 w-9 text-amber-200 transition group-hover:scale-110" aria-hidden="true" /></div>;
                })()}
                <h3 className="font-semibold">{game.title}</h3>
                <p className="mt-1 text-xs text-white/45">{game.blurb}</p>
                <span className="mt-3 inline-flex text-xs font-semibold text-cyan-200">Open game →</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {rest.map((game) => {
            const Icon = ICONS[game.id] ?? Star;
            return (
              <Link key={game.id} href={game.href} className="rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-amber-300/40" data-testid={`lobby-tile-${game.id}`}>
                <Icon className="mb-2 h-5 w-5 text-amber-200" />
                <h3 className="font-semibold">{game.title}</h3>
                <p className="mt-1 text-xs text-white/45">{game.blurb}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
