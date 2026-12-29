import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { celebrate } from "@/lib/celebrationFx";

export function CharityBossGoalCard() {
  const { isAuthenticated } = useAuth();
  const goal = trpc.charity.getBossGoal.useQuery(undefined, { refetchInterval: 6000 });
  const utils = trpc.useUtils();
  const [amount, setAmount] = useState("25");
  const contribute = trpc.charity.contributeToBossGoal.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Contribution recorded on the weekly boss goal.");
        utils.charity.getBossGoal.invalidate();
        utils.activity.getLiveTicker.invalidate();
      }
    },
  });
  const progress = goal.data?.progress ?? 0;
  const unlocked = Boolean(goal.data?.unlocked);
  const wasUnlocked = useRef(false);
  const seenGoal = useRef(false);

  useEffect(() => {
    if (!goal.data) return;
    if (seenGoal.current && unlocked && !wasUnlocked.current) celebrate("boss-unlock");
    wasUnlocked.current = unlocked;
    seenGoal.current = true;
  }, [goal.data, unlocked]);

  return (
    <section
      className={`overflow-hidden rounded-2xl border p-4 ${unlocked ? "border-[#00ff9d]/50 shadow-[0_0_32px_rgba(0,255,157,0.18)]" : "border-white/10"}`}
      data-testid="charity-boss-goal"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-pink-300">Weekly community charity boss</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-black text-white">{goal.data?.causeLabel ?? "Clean Water"} · {goal.data?.targetSky444t ?? 50000} SKY444T</h2>
        <p className="font-mono text-xs text-zinc-400">{goal.data?.contributorCount ?? 0} contributors</p>
      </div>
      <div className="relative mt-4 h-28 overflow-hidden rounded-2xl border border-white/10 bg-black/40">
        <div
          className="boss-thermometer absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#fb7185,#f59e0b,#00ff9d)] transition-[height] duration-700"
          style={{ height: `${progress}%` }}
        />
        <div className="relative z-10 flex h-full flex-col items-center justify-center">
          <p className="font-mono text-2xl font-black text-white">{progress}%</p>
          <p className="text-xs text-white/80">{goal.data?.contributedSky444t ?? 0} / {goal.data?.targetSky444t ?? 50000} SKY444T</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-400">
        {unlocked
          ? "Boss goal unlocked: 2x XP is live and the Super Shop 15% flash sale runs for 24 hours."
          : "Wagers, tips, shop orders, raffles, and direct contributions fill the thermometer."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="h-9 w-24 bg-black/40 font-mono"
          inputMode="numeric"
          aria-label="Boss goal contribution amount"
        />
        <Button
          size="sm"
          disabled={!isAuthenticated || contribute.isPending}
          onClick={() => contribute.mutate({ amount: Math.max(1, Number.parseInt(amount, 10) || 0) })}
        >
          Contribute SKY444T
        </Button>
      </div>
    </section>
  );
}
