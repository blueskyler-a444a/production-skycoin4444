import { Link } from "wouter";
import { COMMUNITY_VOTE_DISCLAIMER, COMMUNITY_VOTE_FORMULA_COPY } from "@shared/community-vote";
import { TRUMP_SOLANA } from "@shared/wallets";

export default function VoteFormula() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto max-w-3xl space-y-5 px-4 py-8">
        <p className="font-mono text-xs tracking-[0.25em] text-emerald-300">VOTING POWER</p>
        <h1 className="text-3xl font-black">How community voting power works</h1>
        <p className="text-sm text-white/60">{COMMUNITY_VOTE_DISCLAIMER}</p>
        <ol className="list-decimal space-y-3 pl-5 text-sm text-white/80">
          {COMMUNITY_VOTE_FORMULA_COPY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        <section className="rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/70">
          <p>Linked wallets can add SKY444T on Sepolia, DOGE, and official TRUMP on Solana.</p>
          <p className="mt-2">Official TRUMP mint: {TRUMP_SOLANA.mint}</p>
          <p className="mt-1 text-xs text-white/45">Mint confirmed from {TRUMP_SOLANA.officialSource}.</p>
        </section>
        <Link href="/vote" className="text-cyan-300 underline">Back to polls</Link>
      </div>
    </div>
  );
}
