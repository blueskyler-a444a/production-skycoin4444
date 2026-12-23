import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { STREAK_CHESTS } from "@shared/habit-loops";

function chestRewardLabel(chest: { sky444t: number; couponBps: number; raffleEntries: number; xp: number; boostHours?: number }) {
  if (chest.sky444t) return `${chest.sky444t} SKY444T`;
  if (chest.couponBps) return "Shop coupon";
  if (chest.raffleEntries) return "Raffle entry";
  if (chest.boostHours) return "2x impact boost";
  return `${chest.xp} XP`;
}

export function StreakChestTrack() {
  const { isAuthenticated } = useAuth();
  const chests = trpc.rewards.getStreakChests.useQuery(undefined, { refetchInterval: 12000 });
  const utils = trpc.useUtils();
  const claim = trpc.rewards.claimStreakChest.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Opened ${result.chest.label}`);
        utils.rewards.getStreakChests.invalidate();
        utils.engagement.hud.invalidate();
      }
    },
  });
  const freeze = trpc.rewards.buyStreakFreeze.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Streak Freeze armed for the next missed day.");
        utils.rewards.getStreakChests.invalidate();
      }
    },
  });

  return (
    <section className="rounded-2xl border border-white/10 p-4" data-testid="streak-chest-track">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">7-day login streak</p>
          <h2 className="text-lg font-black text-white">{chests.data?.streak ?? 0} day streak</h2>
          <p className="text-xs text-zinc-400">Escalating chests on days 1–7. Freeze costs {chests.data?.freezeCost ?? 25} SKY444T.</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="border-cyan-400/30 text-cyan-200"
          disabled={!isAuthenticated || freeze.isPending}
          onClick={() => freeze.mutate()}
          data-testid="buy-streak-freeze"
        >
          Buy Streak Freeze · {chests.data?.freezeCount ?? 0} held
        </Button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {(chests.data?.chests ?? STREAK_CHESTS.map((chest) => ({ ...chest, unlocked: false, claimed: false }))).map((chest) => (
          <div key={chest.day} className={`rounded-xl border p-3 ${chest.unlocked ? "border-amber-300/40 bg-amber-300/10" : "border-white/10"}`}>
            <p className="font-mono text-[10px] text-zinc-400">Day {chest.day}</p>
            <p className="mt-1 text-sm font-semibold text-white">{chest.label}</p>
            <p className="mt-1 text-[11px] text-zinc-400">
              {chestRewardLabel(chest)}
            </p>
            <Button
              size="sm"
              className="mt-2 h-7 w-full text-[11px]"
              disabled={!isAuthenticated || !chest.unlocked || chest.claimed || claim.isPending}
              onClick={() => claim.mutate({ day: chest.day })}
            >
              {chest.claimed ? "Claimed" : chest.unlocked ? "Open" : "Locked"}
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
