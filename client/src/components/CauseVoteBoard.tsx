import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";

export function CauseVoteBoard() {
  const { isAuthenticated } = useAuth();
  const board = trpc.charity.causeVoteBoard.useQuery(undefined, { refetchInterval: 8000 });
  const vote = trpc.charity.castCauseVote.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Karma vote counted for this week");
        board.refetch();
      }
    },
  });

  return (
    <section className="space-y-4" data-testid="cause-vote-board">
      <div>
        <p className="font-mono text-[10px] tracking-[0.22em] text-pink-300">WEEKLY COMMUNITY CAUSE VOTE</p>
        <h2 className="mt-1 text-2xl font-black text-white">Where should this week&apos;s jar lean?</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Signed-in votes are weighted by Good Karma. Bars show the modeled split of {board.data?.poolSky444t ?? 0} sandbox SKY444T for {board.data?.weekKey ?? "this week"}.
        </p>
      </div>
      <div className="space-y-3">
        {(board.data?.causes ?? []).map((cause) => (
          <div key={cause.id} className="rounded-2xl border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-white">{cause.name}</h3>
              <span className="font-mono text-xs text-pink-200">{cause.percent}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="cause-bar h-2.5 rounded-full" style={{ width: `${cause.percent}%` }} />
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              {cause.impact.units} {cause.unit} · {cause.allocatedSky444t} modeled SKY444T
            </p>
            <Button
              size="sm"
              className="mt-3"
              variant={board.data?.myVote === cause.id ? "default" : "outline"}
              disabled={vote.isPending}
              onClick={() => {
                if (!isAuthenticated) {
                  window.location.href = getLoginUrl();
                  return;
                }
                vote.mutate({ causeId: cause.id });
              }}
            >
              {board.data?.myVote === cause.id ? "Your vote" : "Vote with Karma"}
            </Button>
          </div>
        ))}
      </div>
      <p className="text-[11px] leading-5 text-zinc-500">{board.data?.disclaimer}</p>
    </section>
  );
}
