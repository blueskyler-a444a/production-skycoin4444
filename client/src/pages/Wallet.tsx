import { useState } from "react";
import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Wallet as WalletIcon, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";

export default function WalletPage() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const status = trpc.tokenFeatures.status.useQuery();
  const grant = trpc.tokenFeatures.grantStarter.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.alreadyGranted ? "Starter grant already claimed." : `Granted ${result.amount} SKY444T`);
      void wallet.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const [guestOpen, setGuestOpen] = useState(false);

  return (
    <div className="container max-w-4xl overflow-x-hidden py-8 sm:py-10" data-testid="wallet-page">
      <PageHeader backHref="/" icon={WalletIcon} title="SKY444T Wallet" subtitle="In-app Sepolia testnet ledger · email or PGP sign-in" />
      <Sky444tValueLabel className="mb-4" />
      <Card className="surface-card mt-2 space-y-4 p-5 md:p-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Available balance</div>
            <div className="font-mono text-3xl text-cyan-200" data-testid="wallet-balance">
              {wallet.data?.balance ?? 0} SKY444T
            </div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            {status.data?.wallet ? "Wallet on" : "Wallet flag off"}
            {wallet.data?.frozen ? " · frozen" : ""}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          This wallet holds SKY444T testnet utility credits only. TRUMP, DOGE, and other external assets are market-data labels and never mix into this balance.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/transfer"><Button data-testid="wallet-open-transfer">Transfer <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          <Link href="/staking"><Button variant="outline">Stake</Button></Link>
          <Link href="/tip-jar"><Button variant="outline">Tip</Button></Link>
          <Link href="/swap"><Button variant="outline">Testnet swap</Button></Link>
        </div>
        {!isAuthenticated ? (
          <Button className="w-full" data-testid="wallet-guest-cta" onClick={() => setGuestOpen(true)}>
            Sign up to open your wallet
          </Button>
        ) : (
          <Button
            className="w-full"
            data-testid="wallet-claim-starter"
            disabled={grant.isPending}
            onClick={() => grant.mutate()}
          >
            Claim starter SKY444T
          </Button>
        )}
        <div>
          <h2 className="mb-2 font-medium">Recent ledger</h2>
          <div className="space-y-2">
            {(wallet.data?.recent ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No SKY444T movements yet.</p>
            )}
            {(wallet.data?.recent ?? []).map((row, index) => (
              <div key={`${row.reason}-${index}`} className="flex justify-between rounded-lg border border-border/50 px-3 py-2 text-sm">
                <span>{row.reason}</span>
                <span className="font-mono">{row.amount > 0 ? "+" : ""}{row.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
      <GuestTokenSignupPrompt actionLabel="use the wallet" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
