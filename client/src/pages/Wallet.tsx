import { useState } from "react";
import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Wallet as WalletIcon, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Sky444tValueLabel } from "@/components/Sky444tValueLabel";
import { GuestTokenSignupPrompt } from "@/components/GuestTokenSignupPrompt";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

export default function WalletPage() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.tokenFeatures.wallet.useQuery();
  const overview = trpc.missingAreas.wallet.useQuery(undefined, { enabled: isAuthenticated });
  const status = trpc.tokenFeatures.status.useQuery();
  const grant = trpc.tokenFeatures.grantStarter.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.alreadyGranted ? "Starter grant already claimed." : `Granted ${result.amount} SKY444T`);
      void wallet.refetch();
      void overview.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const [guestOpen, setGuestOpen] = useState(false);

  return (
    <div className="container max-w-4xl overflow-x-hidden py-8 sm:py-10" data-testid="wallet-page">
      <PageHeader backHref="/" icon={WalletIcon} title="SKY444T Wallet" subtitle="SKY444T testnet overview · in-app Sepolia ledger · email or PGP sign-in" />
      <Sky444tValueLabel className="mb-4" />
      <p className="mb-3 text-xs text-amber-200">No real-money wallet is connected. No custodial cash wallet is connected. Stripe stays in test mode.</p>
      <p className="mb-4 text-sm text-muted-foreground">{SKY444T_TOKEN.disclaimer}</p>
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
        {isAuthenticated && (
          <>
            <section>
              <h2 className="mb-2 font-medium">Ledger history</h2>
              {overview.isError ? (
                <p className="text-sm text-amber-200">Wallet overview could not load. <button type="button" className="underline" onClick={() => overview.refetch()}>Retry</button></p>
              ) : (overview.data?.ledger ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No ledger rows yet.</p>
              ) : (
                <div className="space-y-2">
                  {(overview.data?.ledger ?? []).map((row, index) => (
                    <div key={`${row.reason}-${index}`} className="flex justify-between gap-3 text-sm">
                      <span>{row.reason}{row.ref ? ` · ${row.ref}` : ""}</span>
                      <span className="font-mono">{row.amount}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-2 font-medium">Tips</h2>
              {(overview.data?.tips ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No tips recorded for this account.</p>
              ) : (
                <div className="space-y-2">
                  {(overview.data?.tips ?? []).map((tip) => (
                    <div key={tip.id} className="flex justify-between text-sm">
                      <span>{tip.surface}</span>
                      <span className="font-mono">{tip.amount} SKY444T</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-2 font-medium">Charity wager history</h2>
              {(overview.data?.wagers ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No charity wager rounds recorded.</p>
              ) : (
                <div className="space-y-2">
                  {(overview.data?.wagers ?? []).map((wager, index) => {
                    const row = wager as { game?: string; won?: boolean; wager?: number };
                    return (
                    <div key={`${row.game ?? "round"}-${index}`} className="flex justify-between text-sm">
                      <span>{row.game ?? "Round"} · {row.won ? "won" : "settled"}</span>
                      <span className="font-mono">{row.wager ?? 0} SKY444T</span>
                    </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/token-store" className="text-cyan-300 underline">Token Store</Link>
          <Link href="/charity" className="text-cyan-300 underline">Charity hub</Link>
        </div>
      </Card>
      <GuestTokenSignupPrompt actionLabel="use the wallet" open={guestOpen} onOpenChange={setGuestOpen} />
    </div>
  );
}
