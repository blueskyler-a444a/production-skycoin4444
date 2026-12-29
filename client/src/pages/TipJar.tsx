import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Gift } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";

export default function TipJar() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("5");
  const [guestOpen, setGuestOpen] = useState(false);
  const tip = trpc.tokenFeatures.tip.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(`Tipped ${result.split.amount} SKY444T`);
      void wallet.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="container max-w-lg overflow-x-hidden py-8" data-testid="tip-jar-page">
      <PageHeader backHref="/wallet" icon={Gift} title="Tip SKY444T" subtitle="Creator tips on the testnet ledger" />
      <Sky444tValueLabel className="mb-4" />
      <Card className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">Balance: {wallet.data?.balance ?? 0} SKY444T · 85% recipient / 10% platform / 5% charity</p>
        <Input value={recipientId} onChange={(event) => setRecipientId(event.target.value.replace(/[^\d]/g, ""))} placeholder="Recipient user id" data-testid="tip-recipient" />
        <Input value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))} placeholder="Amount" data-testid="tip-amount" />
        <Button
          className="w-full"
          data-testid="tip-submit"
          disabled={tip.isPending}
          onClick={() => {
            if (!isAuthenticated) {
              setGuestOpen(true);
              return;
            }
            tip.mutate({
              recipientId: Number(recipientId),
              amount: Number(amount),
              idempotencyKey: `tip-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            });
          }}
        >
          Send tip
        </Button>
      </Card>
      <GuestTokenSignupPrompt actionLabel="tip SKY444T" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
