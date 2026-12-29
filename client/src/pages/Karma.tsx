import { Link } from "wouter";
import { CharityKarmaHub } from "@/components/CharityKarmaHub";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Karma() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-emerald-300">GOOD KARMA</p>
          <h1 className="mt-2 text-3xl font-black">Karma, Mistake Jar, and good deeds</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/55">
            Browse community karma in read-only mode. Signed-in players can drop coins, cheer, and complete deeds. Guests cannot move balances.
          </p>
        </div>
        {!isAuthenticated ? <GuestBrowseCta surface="Good Karma" /> : null}
        <CharityKarmaHub />
        <p className="text-xs text-white/40">
          Weekly Charity Hero season scores also count karma. <Link href="/leaderboards" className="text-cyan-300 underline">Open live seasons</Link>
        </p>
      </div>
    </div>
  );
}
