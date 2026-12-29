import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { gameWinDrip } from "@shared/charity-full-circle";

export function GameImpactResult({
  won,
  winRef,
}: {
  won: boolean;
  winRef: string;
}) {
  const { isAuthenticated } = useAuth();
  const donate = trpc.charityFullCircle.donateWin.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Donate your win recorded · +${result.awarded} Impact Points`);
    },
    onError: () => toast.error("Sign in to donate a win to the community pot."),
  });
  const drip = gameWinDrip(won);

  return (
    <div className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/5 p-3" data-testid="game-impact-result">
      <p className="text-xs text-rose-100">
        Impact counter · {won ? `+${drip} demo-chip charity drip` : "no win drip this round"} · recognition only
      </p>
      {won && (
        <Button
          size="sm"
          className="mt-2"
          disabled={!isAuthenticated || donate.isPending}
          onClick={() => donate.mutate({ winRef })}
          data-testid="donate-your-win"
        >
          Donate your win
        </Button>
      )}
      {!isAuthenticated && won ? <p className="mt-1 text-[11px] text-zinc-400">Sign in to add this drip to the shared ledger.</p> : null}
    </div>
  );
}
