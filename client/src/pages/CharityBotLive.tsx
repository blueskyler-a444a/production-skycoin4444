import { Link } from "wouter";
import { CharityBotCard } from "@/components/CharityBotCard";
import { trpc } from "@/lib/trpc";
import { CHARITY_BOT_DISCLAIMER } from "@shared/charity-bot";

export default function CharityBotLive() {
  const live = trpc.sprint100.live.useQuery(undefined, { refetchInterval: 2500 });
  const history = trpc.sprint100.history.useQuery({ limit: 16 }, { refetchInterval: 8000 });

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-3 py-4 pb-28 text-white sm:px-4">
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-amber-300">LIVE CHARITY TABLE</p>
          <h1 className="mt-1 text-2xl font-black sm:text-4xl">Lucky the Charity Bot</h1>
          <p className="mt-2 text-sm text-white/55">{CHARITY_BOT_DISCLAIMER}</p>
        </div>
        <CharityBotCard />
        <section className="rounded-md border border-white/10 bg-[#10141c]/90 p-4">
          <h2 className="text-sm font-bold">Provable fairness</h2>
          <p className="mt-1 text-xs text-white/45">Server seed stays hashed until the hand settles. Same guest blackjack shoe as `/game/blackjack`.</p>
          <dl className="mt-3 space-y-1 break-all font-mono text-[11px] text-white/70">
            <div>hash: {live.data?.seeds?.serverSeedHash ?? "—"}</div>
            <div>client seed: {live.data?.seeds?.clientSeed ?? "—"}</div>
            <div>nonce: {live.data?.seeds?.nonce ?? "—"}</div>
            <div>revealed seed: {live.data?.seeds?.revealedServerSeed ?? "hidden until settle"}</div>
          </dl>
        </section>
        <section className="rounded-md border border-white/10 bg-[#10141c]/90 p-4">
          <h2 className="text-sm font-bold">Hand history · total raised {live.data?.totalRaisedPoints ?? 0} impact pts</h2>
          <div className="mt-3 space-y-2">
            {(history.data ?? []).length === 0 ? <p className="text-xs text-white/40">No settled hands yet.</p> : null}
            {(history.data ?? []).map(hand => (
              <div key={hand.id} className="rounded border border-white/10 p-2 text-xs text-white/70">
                <p>#{hand.id} · {hand.outcome ?? "live"} · {hand.pointsAwarded} pts</p>
                <p className="text-white/45">{hand.commentary}</p>
                <p className="break-all font-mono text-[10px] text-white/35">hash {hand.serverSeedHash.slice(0, 16)}… nonce {hand.nonce}</p>
              </div>
            ))}
          </div>
        </section>
        <Link href="/social" className="inline-block text-sm text-[#00ff9d]">Back to the feed</Link>
      </div>
    </div>
  );
}
