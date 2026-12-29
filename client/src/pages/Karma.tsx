import { Link } from "wouter";
import { CharityImpactCalculator } from "@/components/CharityImpactCalculator";
import { CharityKarmaHub } from "@/components/CharityKarmaHub";
import { GOOD_KARMA_DISCLAIMER } from "@shared/good-karma";

export default function Karma() {
  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-4 py-8 text-zinc-100" data-testid="karma-page">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-3">
          <p className="font-mono text-[11px] tracking-[0.28em] text-emerald-300">GOOD KARMA & CHARITY IMPACT</p>
          <h1 className="text-3xl font-black sm:text-4xl">Pledge modeled impact, then share the card</h1>
          <p className="max-w-3xl text-sm leading-6 text-zinc-400">{GOOD_KARMA_DISCLAIMER}</p>
          <p className="text-sm">
            <Link href="/charity" className="text-emerald-300 underline">Open the Charity Hub</Link>
          </p>
        </header>
        <CharityImpactCalculator />
        <CharityKarmaHub />
      </div>
    </div>
  );
}
