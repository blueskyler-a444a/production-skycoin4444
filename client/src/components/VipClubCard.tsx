import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

function requestId() {
  return `vip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function VipClubCard({ creatorId }: { creatorId: number }) {
  const { isAuthenticated, user } = useAuth();
  const utils = trpc.useUtils();
  const club = trpc.creators.vipClub.useQuery({ creatorId }, { retry: false });
  const feed = trpc.creators.vipFeed.useQuery(
    { creatorId },
    { enabled: Boolean(isAuthenticated && club.data && "membership" in club.data && (club.data.membership || user?.id === creatorId)), retry: false },
  );
  const joinHangout = trpc.hangouts.joinVipClub.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.alreadyMember ? "VIP badge already active." : "Joined VIP Club. 10% routed to charity.");
      void utils.creators.vipClub.invalidate({ creatorId });
      void utils.creators.vipFeed.invalidate({ creatorId });
    },
  });
  const joinCreator = trpc.creators.joinVipClub.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("VIP Supporter Badge unlocked.");
      void utils.creators.vipClub.invalidate({ creatorId });
    },
  });

  if (!club.data || !("club" in club.data) || !club.data.success) {
    return (
      <section className="cyber-card p-4" data-testid="vip-club-empty">
        <p className="text-sm text-zinc-400">This creator has not opened a VIP Club yet.</p>
      </section>
    );
  }

  const data = club.data;
  return (
    <section className="cyber-card space-y-3 p-4" aria-labelledby="vip-club-heading" data-testid="vip-club-card">
      <div className="flex items-center justify-between gap-2">
        <h2 id="vip-club-heading" className="font-mono text-sm tracking-[0.18em] text-amber-300">{data.club.name}</h2>
        {data.badge && (
          <span className="rounded-full border border-amber-300/50 bg-amber-300/10 px-2 py-0.5 font-mono text-[10px] text-amber-200" data-testid="vip-badge">
            {data.badge}
          </span>
        )}
      </div>
      <p className="text-xs text-zinc-400">Monthly pass {data.club.monthlyPassSky444t} SKY444T · 10% automatically routed to charity.</p>
      <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
        {data.club.perks.map((perk) => <li key={perk}>{perk}</li>)}
      </ul>
      {!data.membership && user?.id !== creatorId && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={!isAuthenticated || joinHangout.isPending}
            data-testid="join-vip-club"
            onClick={() => joinHangout.mutate({ creatorId, clientRequestId: requestId() })}
          >
            Join VIP Club
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!isAuthenticated || joinCreator.isPending}
            onClick={() => joinCreator.mutate({ creatorId, clientRequestId: requestId() })}
          >
            Join with 1 click
          </Button>
        </div>
      )}
      <div>
        <p className="font-mono text-[11px] text-zinc-500">TOP SUPPORTERS</p>
        <ol className="mt-1 space-y-1 text-xs text-zinc-300">
          {data.leaderboard.map((row) => (
            <li key={row.userId}>#{row.rank} user {row.userId} · {row.amount} SKY444T</li>
          ))}
          {data.leaderboard.length === 0 && <li>No supporters yet.</li>}
        </ol>
      </div>
      {feed.data && "updates" in feed.data && feed.data.success && (
        <div data-testid="vip-lounge-feed">
          <p className="font-mono text-[11px] text-zinc-500">VIP LOUNGE FEED</p>
          <ul className="mt-1 space-y-1 text-xs text-zinc-300">
            {feed.data.updates.map((update) => <li key={update.id}>{update.body}</li>)}
            {feed.data.updates.length === 0 && <li>No VIP updates yet.</li>}
          </ul>
        </div>
      )}
    </section>
  );
}
