import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export default function MatchFeed() {
  const { isAuthenticated } = useAuth();
  const matches = trpc.datingHub.matches.useQuery(undefined, { enabled: isAuthenticated });
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-8 pb-24 text-white">
      <h1 className="text-2xl font-black">Dating matches</h1>
      <p className="mt-2 text-sm text-zinc-400">Mutual likes unlock a private Messages thread. No invented compatibility scores.</p>
      <div className="mt-4 space-y-2">
        {(matches.data ?? []).length === 0 && <p className="text-sm text-zinc-500">No stored matches yet.</p>}
        {(matches.data ?? []).map((match) => (
          <Link key={match.id} href="/messages" className="block rounded-lg border border-white/10 p-3 text-sm text-[#00ff9d]">Peer {match.peerId} · open private chat</Link>
        ))}
      </div>
      <Link href="/dating" className="mt-4 inline-block text-sm underline">Back to dating hub</Link>
    </div>
  );
}
