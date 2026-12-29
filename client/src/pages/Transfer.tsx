import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";

export default function TransferPage() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("5");
  const [guestOpen, setGuestOpen] = useState(false);
  const transfer = trpc.tokenFeatures.transfer.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(`Sent ${result.amount} SKY444T`);
      void wallet.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="container max-w-lg overflow-x-hidden py-8" data-testid="transfer-page">
      <PageHeader backHref="/wallet" icon={ArrowUpRight} title="Transfer SKY444T" subtitle="Atomic in-app ledger transfer" />
      <Sky444tValueLabel className="mb-4" />
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">Balance: <span className="font-mono text-cyan-200">{wallet.data?.balance ?? 0} SKY444T</span></p>
        <Input value={to} onChange={(event) => setTo(event.target.value)} placeholder="Recipient user id or username" data-testid="transfer-to" />
        <Input value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))} placeholder="Amount" data-testid="transfer-amount" />
        <Button
          className="w-full"
          data-testid="transfer-submit"
          disabled={transfer.isPending}
          onClick={() => {
            if (!isAuthenticated) {
              setGuestOpen(true);
              return;
            }
            transfer.mutate({
              to,
              amount: Number(amount),
              idempotencyKey: `xfer-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            });
          }}
        >
          Send SKY444T
        </Button>
      </Card>
      <GuestTokenSignupPrompt actionLabel="transfer SKY444T" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
