import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";
import { TOKEN_STAKING_APR_LABEL, TOKEN_STAKING_POOLS } from "@shared/token-features";

export default function StakingPortal() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const stakes = trpc.tokenFeatures.stakes.useQuery(undefined, { enabled: isAuthenticated });
  const [amount, setAmount] = useState("10");
  const [guestOpen, setGuestOpen] = useState(false);
  const stake = trpc.tokenFeatures.stake.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Staked ${result.position.amount} SKY444T · ${TOKEN_STAKING_APR_LABEL}`);
      void wallet.refetch();
      void stakes.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const claim = trpc.tokenFeatures.claimStake.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Claimed ${result.amount} SKY444T testnet rewards`);
      void stakes.refetch();
      void wallet.refetch();
    },
  });
  const unstake = trpc.tokenFeatures.unstake.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Unstaked ${result.amount} SKY444T`);
      void stakes.refetch();
      void wallet.refetch();
    },
  });

  return (
    <div className="container max-w-4xl overflow-x-hidden py-8" data-testid="staking-page">
      <PageHeader backHref="/wallet" icon={Lock} title="SKY444T Staking" subtitle={`Off-chain ledger staking · ${TOKEN_STAKING_APR_LABEL}`} />
      <Sky444tValueLabel className="mb-4" />
      <p className="mb-4 text-sm text-muted-foreground">
        APR figures are {TOKEN_STAKING_APR_LABEL}. They are not cash yield, not a bank product, and not available for TRUMP or DOGE.
      </p>
      <div className="grid gap-3">
        {TOKEN_STAKING_POOLS.map((pool) => (
          <Card key={pool.id} className="space-y-3 p-4" data-testid={`stake-pool-${pool.id}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-medium">{pool.label}</div>
                <div className="text-xs text-amber-200">{(pool.aprBps / 100).toFixed(2)}% APR · {TOKEN_STAKING_APR_LABEL}</div>
              </div>
              <div className="font-mono text-xs">{pool.lockDays}d lock</div>
            </div>
            <Input value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))} data-testid="stake-amount" />
            <Button
              className="w-full"
              data-testid={`stake-submit-${pool.id}`}
              disabled={stake.isPending}
              onClick={() => {
                if (!isAuthenticated) {
                  setGuestOpen(true);
                  return;
                }
                stake.mutate({
                  poolId: pool.id,
                  amount: Number(amount),
                  idempotencyKey: `stake-${pool.id}-${Date.now()}`,
                });
              }}
            >
              Stake SKY444T
            </Button>
          </Card>
        ))}
      </div>
      <Card className="mt-4 space-y-3 p-4">
        <h2 className="font-medium">Your stakes</h2>
        <p className="text-sm text-muted-foreground">Wallet: {wallet.data?.balance ?? 0} SKY444T</p>
        {(stakes.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No active stakes.</p>}
        {(stakes.data ?? []).map((row) => (
          <div key={row.id} className="rounded-lg border border-border/50 p-3 text-sm">
            <div className="flex justify-between"><span>{row.poolId}</span><span className="font-mono">{row.amount} SKY444T</span></div>
            <div className="text-xs text-amber-200">Pending {row.pendingRewards} · {TOKEN_STAKING_APR_LABEL}</div>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => claim.mutate({ positionId: row.id })}>Claim rewards</Button>
              <Button size="sm" variant="outline" onClick={() => unstake.mutate({ positionId: row.id })}>Unstake</Button>
            </div>
          </div>
        ))}
      </Card>
      <GuestTokenSignupPrompt actionLabel="stake SKY444T" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
