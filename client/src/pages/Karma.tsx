import { Link } from "wouter";
import { CharityImpactCalculator } from "@/components/CharityImpactCalculator";
import { CharityFullCircleHub } from "@/components/CharityFullCircleHub";
import { CharityKarmaHub } from "@/components/CharityKarmaHub";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { useAuth } from "@/_core/hooks/useAuth";
import { GOOD_KARMA_DISCLAIMER } from "@shared/good-karma";

export default function Karma() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-4 py-8 text-zinc-100" data-testid="karma-page">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-3">
          <p className="font-mono text-[11px] tracking-[0.28em] text-emerald-300">GOOD KARMA & CHARITY IMPACT</p>
          <h1 className="text-3xl font-black sm:text-4xl">Karma, Mistake Jar, and a shareable pledge card</h1>
          <p className="max-w-3xl text-sm leading-6 text-zinc-400">
            Browse community karma in read-only mode. Signed-in players can drop coins, cheer, and complete deeds. Guests cannot move balances.
          </p>
          <p className="max-w-3xl text-sm leading-6 text-zinc-400">{GOOD_KARMA_DISCLAIMER}</p>
          {!isAuthenticated ? <GuestBrowseCta surface="Good Karma" /> : null}
          <p className="text-sm">
            <Link href="/charity" className="text-emerald-300 underline">Open the Charity Hub</Link>
            {" · "}
            <Link href="/leaderboards" className="text-cyan-300 underline">Open live seasons</Link>
          </p>
        </header>
        <CharityImpactCalculator />
        <CharityFullCircleHub />
        <CharityKarmaHub />
      </div>
    </div>
  );
}
