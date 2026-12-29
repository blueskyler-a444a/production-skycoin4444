import { Link } from "wouter";
import { BlackjackTable } from "@/components/guest/BlackjackTable";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";

export default function GameBlackjack() {
  const guest = useGuestPlay();
  const chips = guest.session?.chips ?? 0;
  const handle = guest.session?.handle ?? "Guest";
  const streak = guest.session?.streak ?? 0;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-3xl space-y-2 px-4 py-3 pb-44">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">FEATURED TABLE</p>
            <h1 className="mt-1 text-2xl font-black sm:text-4xl">Blackjack</h1>
            <p className="mt-1 hidden max-w-xl text-sm text-white/55 sm:block">Pays 3:2. Guests play immediately with demo chips. Real-money wagering is disabled.</p>
          </div>
          <Link href="/casino" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Casino lobby</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening a guest table…</p> : null}
        {guest.start.isError ? <p className="text-sm text-amber-200">Guest table could not start. Refresh to retry.</p> : null}
        <GuestPlayChrome compact chips={chips} handle={handle} streak={streak} token={guest.token} onLimitsSaved={() => guest.refresh()} />
        <BlackjackTable token={guest.token} chips={chips} initialTable={guest.session && "blackjack" in guest.session ? guest.session.blackjack : undefined} onSettled={() => guest.refresh()} />
        <GuestPlayChrome chips={chips} handle={handle} streak={streak} token={guest.token} onLimitsSaved={() => guest.refresh()} />
      </div>
    </div>
  );
}
