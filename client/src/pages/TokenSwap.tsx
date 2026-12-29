import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";

export default function TokenSwap() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const [amount, setAmount] = useState("5");
  const [guestOpen, setGuestOpen] = useState(false);
  const swap = trpc.tokenFeatures.swap.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Swapped ${result.spent} ${result.from} for ${result.received} ${result.to}`);
      void wallet.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="container max-w-lg overflow-x-hidden py-8" data-testid="swap-page">
      <PageHeader backHref="/wallet" icon={ArrowLeftRight} title="SKY444T Testnet Swap" subtitle="Sepolia ledger pair only · SKY444T ↔ tCREDIT" />
      <Sky444tValueLabel className="mb-4" />
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">
          SKY444T {wallet.data?.balance ?? 0} · tCREDIT {wallet.data?.tCreditBalance ?? 0}
        </p>
        <p className="text-xs text-amber-200">
          TRUMP and DOGE are external market-data assets. They are not swappable into SKY444T and have no SKY444T cash value.
        </p>
        <Input value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))} data-testid="swap-amount" />
        <Button
          className="w-full"
          data-testid="swap-submit"
          disabled={swap.isPending}
          onClick={() => {
            if (!isAuthenticated) {
              setGuestOpen(true);
              return;
            }
            swap.mutate({
              from: "SKY444T",
              to: "tCREDIT",
              amount: Number(amount),
              idempotencyKey: `swap-${Date.now()}`,
            });
          }}
        >
          Swap SKY444T to tCREDIT
        </Button>
        <Button
          variant="outline"
          className="w-full"
          disabled={swap.isPending}
          onClick={() => {
            if (!isAuthenticated) {
              setGuestOpen(true);
              return;
            }
            swap.mutate({
              from: "tCREDIT",
              to: "SKY444T",
              amount: Number(amount),
              idempotencyKey: `swap-back-${Date.now()}`,
            });
          }}
        >
          Swap tCREDIT to SKY444T
        </Button>
      </Card>
      <GuestTokenSignupPrompt actionLabel="swap SKY444T" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
