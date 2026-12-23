import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { emitRewardBurst } from "@/lib/rewardFx";

export function DailyQuestsPanel({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const quests = trpc.engagement.quests.useQuery(undefined, { refetchInterval: 8000 });
  const claim = trpc.engagement.claimQuest.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Faucet paid ${result.amount} SKY444T · ${result.multiplier}x streak`);
        emitRewardBurst({ sky444t: result.amount, label: "Daily faucet" });
      }
      utils.engagement.quests.invalidate();
      utils.engagement.hud.invalidate();
      utils.ecosystemPillars.treasury.invalidate();
    },
  });

  return (
    <div className={`space-y-3 ${compact ? "" : "rounded-2xl border border-[#00ff9d]/20 bg-black/40 p-4"}`} data-testid="daily-quests-panel">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#00ff9d]">DAILY QUESTS · SANDBOX FAUCET</p>
          <p className="text-xs text-zinc-400">Streak multiplier {quests.data?.multiplier ?? 1}x · {SKY444T_TOKEN.disclaimer}</p>
        </div>
      </div>
      {!isAuthenticated && (
        <p className="text-sm text-zinc-400">
          <Link href="/login" className="text-[#00ff9d] underline">Sign in with PGP</Link> to track quests and claim $0-value SKY444T.
        </p>
      )}
      <div className="space-y-2">
        {(quests.data?.quests ?? []).map((quest) => (
          <div key={quest.id} className={`rounded-xl border p-3 ${quest.completed ? "border-emerald-400/40 bg-emerald-400/10" : "border-white/10"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-white">{quest.title}</p>
                <p className="text-xs text-zinc-400">{quest.summary}</p>
                <p className="mt-1 font-mono text-[11px] text-amber-200">{quest.progress}/{quest.target} · {quest.reward} SKY444T</p>
              </div>
              <div className="flex flex-col gap-1">
                <Link href={quest.href} onClick={() => onNavigate?.()} className="font-mono text-[11px] text-[#00ff9d] underline">Go</Link>
                {isAuthenticated ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!quest.completed || quest.claimed || claim.isPending}
                    onClick={() => claim.mutate({ questId: quest.id })}
                  >
                    {quest.claimed ? "Claimed" : "Claim"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      toast.message("Sign in with PGP to claim sandbox quest rewards.");
                      onNavigate?.();
                      window.location.href = "/login";
                    }}
                  >
                    Sign in to claim
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
