import { Link } from "wouter";
import { RouletteTable } from "@/components/guest/RouletteTable";
import { GuestPlayChrome } from "@/components/guest/GuestPlayChrome";
import { useGuestPlay } from "@/hooks/useGuestPlay";

export default function GameRoulette() {
  const guest = useGuestPlay();
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-4xl space-y-4 px-4 py-6 pb-40">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.28em] text-rose-300">EUROPEAN ROULETTE</p>
            <h1 className="mt-1 text-3xl font-black sm:text-4xl">Roulette</h1>
            <p className="mt-2 max-w-xl text-sm text-white/55">Animated single-zero wheel with inside and outside chip bets. Demo chips have zero cash value.</p>
          </div>
          <Link href="/casino" className="rounded-full border border-white/10 px-3 py-1.5 text-sm">Casino lobby</Link>
        </div>
        {guest.start.isPending && !guest.session ? <p className="text-sm text-white/45">Opening roulette…</p> : null}
        {guest.start.isError ? <p className="text-sm text-amber-200">Roulette could not start. Refresh to retry.</p> : null}
        <RouletteTable token={guest.token} chips={guest.session?.chips ?? 0} onSettled={() => guest.refresh()} />
        <GuestPlayChrome chips={guest.session?.chips ?? 0} handle={guest.session?.handle ?? "Guest"} streak={guest.session?.streak ?? 0} token={guest.token} onLimitsSaved={() => guest.refresh()} />
      </div>
    </div>
  );
}
